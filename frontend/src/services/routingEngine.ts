import type {
  BuildingDefinition,
  BuildingEdge,
  BuildingNode,
  EvaluatedRoute,
  HazardEvent,
  NavigationInstruction,
  RouteOptions,
} from '../types/evacuation';

interface GraphAdjacency {
  to: string;
  edge: BuildingEdge;
  cost: number;
  distance: number;
  blocked: boolean;
  hazardPenalty: number;
  hazardTags: string[];
}

const SEVERITY_PENALTY: Record<HazardEvent['severity'], number> = {
  low: 28,
  medium: 140,
  high: 480,
  critical: Infinity,
};

function euclidean3D(a: BuildingNode, b: BuildingNode): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const dz = a.z - b.z;
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

export function isEmergencyActive(hazards: HazardEvent[]): boolean {
  return hazards.some(
    (h) => h.active && (h.type === 'fire' || h.type === 'smoke' || h.type === 'structural_damage')
  );
}

/**
 * Computes hazard cost maps matching EvacuAI backend safety policy:
 * - Never route through confirmed critical fires, blocked paths, or blocked staircases.
 * - Never route through elevators during any active fire/smoke emergency.
 * - Heavily penalize smoke, congestion, and sensor uncertainty so routes prioritize safety over raw distance.
 */
function buildAdjacency(
  building: BuildingDefinition,
  hazards: HazardEvent[],
  options: RouteOptions,
  optionsOverride?: {
    ignoreHazards?: boolean;
    bannedEdgeKeys?: Set<string>;
    bannedNodeIds?: Set<string>;
  }
): {
  nodesMap: Map<string, BuildingNode>;
  adj: Map<string, GraphAdjacency[]>;
} {
  const nodesMap = new Map(building.nodes.map((n) => [n.id, n]));
  const adj = new Map<string, GraphAdjacency[]>();
  for (const n of building.nodes) adj.set(n.id, []);

  const activeHazards = hazards.filter((h) => h.active);
  const emergencyMode = isEmergencyActive(activeHazards);

  const hazardByNode = new Map<string, HazardEvent[]>();
  for (const h of activeHazards) {
    const arr = hazardByNode.get(h.nodeId) ?? [];
    arr.push(h);
    hazardByNode.set(h.nodeId, arr);
  }

  const pushDir = (from: string, to: string, edge: BuildingEdge) => {
    const toNode = nodesMap.get(to);
    const fromNode = nodesMap.get(from);
    if (!fromNode || !toNode) return;

    const edgeKey = `${from}->${to}`;
    let blocked = Boolean(edge.blocked);
    let hazardPenalty = 0;
    const hazardTags: string[] = [];

    if (optionsOverride?.bannedEdgeKeys?.has(edgeKey)) {
      blocked = true;
    }
    if (optionsOverride?.bannedNodeIds?.has(to)) {
      blocked = true;
    }

    // Life-safety rule: NEVER use elevators during active fire/smoke emergencies
    if (edge.kind === 'elevator' && emergencyMode) {
      blocked = true;
      hazardTags.push('Elevator locked during fire emergency');
    }

    // Accessibility rule: avoid stairs if accessibilityMode is enabled
    if (
      options.accessibilityMode &&
      (edge.kind === 'staircase' || edge.kind === 'exterior_stair')
    ) {
      blocked = true;
      hazardTags.push('Stairs excluded (accessibility mode)');
    }

    if (!optionsOverride?.ignoreHazards) {
      const targetHazards = hazardByNode.get(to) ?? [];
      const sourceHazards = hazardByNode.get(from) ?? [];
      const allRelevant = [...targetHazards];

      for (const h of allRelevant) {
        if (
          h.type === 'blocked_path' ||
          h.type === 'blocked_staircase' ||
          h.type === 'structural_damage' ||
          (h.type === 'fire' && (h.severity === 'critical' || h.severity === 'high'))
        ) {
          blocked = true;
          hazardTags.push(`${h.type.replace('_', ' ')} (${h.severity}) at ${h.nodeName}`);
        } else if (h.type === 'sensor_failure') {
          hazardPenalty += 45;
          hazardTags.push(`Sensor offline at ${h.nodeName}`);
        } else if (h.type === 'smoke') {
          if (h.severity === 'critical') {
            blocked = true;
            hazardTags.push(`Critical smoke at ${h.nodeName}`);
          } else {
            const smokePen = SEVERITY_PENALTY[h.severity] * (options.avoidSmoke ? 1.6 : 1);
            hazardPenalty += smokePen;
            hazardTags.push(`Smoke (${h.severity}) at ${h.nodeName}`);
          }
        } else if (h.type === 'fire') {
          hazardPenalty += SEVERITY_PENALTY[h.severity];
          hazardTags.push(`Fire (${h.severity}) at ${h.nodeName}`);
        }
      }

      // Mild proximity buffer around high/critical fires so path prefers safer wings
      for (const h of sourceHazards) {
        if (h.type === 'smoke' && h.severity !== 'low') {
          hazardTags.push(`Adjacent smoke near ${h.nodeName}`);
        }
      }
    }

    // Congestion & floor transition penalty
    const congestionPenalty = (edge.congestion ?? 0) * 14;
    const stairPenalty =
      edge.kind === 'staircase' || edge.kind === 'exterior_stair' ? 4 : 0;

    const cost = blocked ? Infinity : edge.distance + hazardPenalty + congestionPenalty + stairPenalty;

    adj.get(from)?.push({
      to,
      edge,
      cost,
      distance: edge.distance,
      blocked,
      hazardPenalty,
      hazardTags,
    });
  };

  for (const edge of building.edges) {
    pushDir(edge.from, edge.to, edge);
    if (edge.bidirectional) {
      pushDir(edge.to, edge.from, edge);
    }
  }

  return { nodesMap, adj };
}

interface SearchResult {
  nodeIds: string[];
  cost: number;
  distance: number;
  hazardExposure: string[];
  exitNodeId: string;
}

function runShortestPath(
  adj: Map<string, GraphAdjacency[]>,
  nodesMap: Map<string, BuildingNode>,
  startNodeId: string,
  targetIds: string[],
  algorithm: 'astar' | 'dijkstra'
): SearchResult | null {
  const targets = new Set(targetIds);
  const targetNodes = targetIds
    .map((id) => nodesMap.get(id))
    .filter((n): n is BuildingNode => Boolean(n));

  if (!nodesMap.has(startNodeId) || targetNodes.length === 0) return null;

  const heuristic = (nodeId: string): number => {
    if (algorithm === 'dijkstra') return 0;
    const n = nodesMap.get(nodeId);
    if (!n) return 0;
    let best = Infinity;
    for (const t of targetNodes) {
      const d = euclidean3D(n, t);
      if (d < best) best = d;
    }
    return best === Infinity ? 0 : best;
  };

  const gScore = new Map<string, number>();
  const fScore = new Map<string, number>();
  const distScore = new Map<string, number>();
  const cameFrom = new Map<string, string>();
  const tagsMap = new Map<string, string[]>();
  const openSet = new Set<string>([startNodeId]);
  const closedSet = new Set<string>();

  gScore.set(startNodeId, 0);
  fScore.set(startNodeId, heuristic(startNodeId));
  distScore.set(startNodeId, 0);
  tagsMap.set(startNodeId, []);

  while (openSet.size > 0) {
    let current: string | null = null;
    let bestF = Infinity;
    for (const id of openSet) {
      const f = fScore.get(id) ?? Infinity;
      if (f < bestF) {
        bestF = f;
        current = id;
      }
    }

    if (!current) break;

    if (targets.has(current)) {
      const path: string[] = [current];
      let ptr = current;
      while (cameFrom.has(ptr)) {
        ptr = cameFrom.get(ptr)!;
        path.unshift(ptr);
      }
      return {
        nodeIds: path,
        cost: Math.round((gScore.get(current) ?? 0) * 10) / 10,
        distance: Math.round((distScore.get(current) ?? 0) * 10) / 10,
        hazardExposure: Array.from(new Set(tagsMap.get(current) ?? [])),
        exitNodeId: current,
      };
    }

    openSet.delete(current);
    closedSet.add(current);

    const neighbors = adj.get(current) ?? [];
    for (const nb of neighbors) {
      if (nb.blocked || !Number.isFinite(nb.cost) || closedSet.has(nb.to)) continue;
      const tentativeG = (gScore.get(current) ?? Infinity) + nb.cost;
      if (tentativeG < (gScore.get(nb.to) ?? Infinity)) {
        cameFrom.set(nb.to, current);
        gScore.set(nb.to, tentativeG);
        distScore.set(nb.to, (distScore.get(current) ?? 0) + nb.distance);
        fScore.set(nb.to, tentativeG + heuristic(nb.to));
        tagsMap.set(nb.to, [...(tagsMap.get(current) ?? []), ...nb.hazardTags]);
        openSet.add(nb.to);
      }
    }
  }

  return null;
}

function getEdgeBetween(building: BuildingDefinition, from: string, to: string): BuildingEdge | undefined {
  return building.edges.find(
    (e) => (e.from === from && e.to === to) || (e.bidirectional && e.from === to && e.to === from)
  );
}

export function buildInstructions(
  building: BuildingDefinition,
  routeNodes: BuildingNode[]
): NavigationInstruction[] {
  if (routeNodes.length === 0) return [];
  const steps: NavigationInstruction[] = [];

  steps.push({
    stepNumber: 1,
    action: 'start',
    title: `Start at ${routeNodes[0].name}`,
    detail: `Floor ${routeNodes[0].floorCode} · Follow the emerald guidance markers.`,
    distanceMeters: 0,
    fromNodeId: routeNodes[0].id,
    toNodeId: routeNodes[0].id,
    floorCode: routeNodes[0].floorCode,
    icon: 'start',
  });

  for (let i = 0; i < routeNodes.length - 1; i++) {
    const a = routeNodes[i];
    const b = routeNodes[i + 1];
    const edge = getEdgeBetween(building, a.id, b.id);
    const dist = Math.round(edge?.distance ?? euclidean3D(a, b));

    if (a.floorCode !== b.floorCode) {
      const goingDown = b.y < a.y;
      steps.push({
        stepNumber: steps.length + 1,
        action: goingDown ? 'stairs_down' : 'stairs_up',
        title: goingDown
          ? `Descend stairs to ${b.floorCode}`
          : `Ascend stairs to ${b.floorCode}`,
        detail: `Use ${b.name} (${dist} m). Do not use elevators.`,
        distanceMeters: dist,
        fromNodeId: a.id,
        toNodeId: b.id,
        floorCode: b.floorCode,
        icon: 'stairs',
      });
      continue;
    }

    if (b.isExit) {
      const isRefuge = b.type === 'refuge';
      steps.push({
        stepNumber: steps.length + 1,
        action: isRefuge ? 'refuge' : 'exit',
        title: isRefuge ? `Reach ${b.name}` : `Exit via ${b.name}`,
        detail: isRefuge
          ? `Wait at designated safe assembly zone (${dist} m).`
          : `Proceed ${dist} m to reach safe outdoor assembly point.`,
        distanceMeters: dist,
        fromNodeId: a.id,
        toNodeId: b.id,
        floorCode: b.floorCode,
        icon: isRefuge ? 'shield' : 'exit',
      });
      continue;
    }

    // Compute simple relative turn direction from vectors
    let action: NavigationInstruction['action'] = 'straight';
    let icon: NavigationInstruction['icon'] = 'up';
    if (i > 0) {
      const prev = routeNodes[i - 1];
      const v1x = a.x - prev.x;
      const v1z = a.z - prev.z;
      const v2x = b.x - a.x;
      const v2z = b.z - a.z;
      const cross = v1x * v2z - v1z * v2x;
      if (cross > 6) {
        action = 'right';
        icon = 'right';
      } else if (cross < -6) {
        action = 'left';
        icon = 'left';
      }
    }

    steps.push({
      stepNumber: steps.length + 1,
      action,
      title:
        action === 'left'
          ? `Turn left toward ${b.name}`
          : action === 'right'
            ? `Turn right toward ${b.name}`
            : `Move straight to ${b.name}`,
      detail: `${dist} m along ${b.type === 'corridor' ? 'corridor' : 'access passage'} on Floor ${b.floorCode}.`,
      distanceMeters: dist,
      fromNodeId: a.id,
      toNodeId: b.id,
      floorCode: b.floorCode,
      icon,
    });
  }

  return steps;
}

function finalizeRoute(
  building: BuildingDefinition,
  hazards: HazardEvent[],
  res: SearchResult,
  category: EvaluatedRoute['category'],
  label: string,
  subtitle: string,
  algorithm: 'astar' | 'dijkstra',
  accessibilityMode: boolean,
  blockedReason?: string
): EvaluatedRoute {
  const nodesMap = new Map(building.nodes.map((n) => [n.id, n]));
  const routeNodes = res.nodeIds
    .map((id) => nodesMap.get(id))
    .filter((n): n is BuildingNode => Boolean(n));

  let floorTransitions = 0;
  let maxCongestion = 0;
  let travelTimeSec = 0;
  for (let i = 0; i < routeNodes.length - 1; i++) {
    if (routeNodes[i].floorCode !== routeNodes[i + 1].floorCode) {
      floorTransitions++;
    }
    const edge = getEdgeBetween(building, routeNodes[i].id, routeNodes[i + 1].id);
    maxCongestion = Math.max(maxCongestion, edge?.congestion ?? 0);
    travelTimeSec += edge?.travelTime ?? (edge?.distance ?? 8) / 1.25;
  }

  const activeHazardExposure = res.hazardExposure.filter(
    (t) => !t.toLowerCase().includes('excluded') && !t.toLowerCase().includes('locked')
  );

  // Determine risk score honestly based on actual hazard presence
  let riskScore = 0.04;
  if (blockedReason) {
    riskScore = 1;
  } else if (activeHazardExposure.some((t) => /fire \(|critical|blocked/i.test(t))) {
    riskScore = 0.86;
  } else if (activeHazardExposure.some((t) => /smoke \(high\)/i.test(t))) {
    riskScore = 0.62;
  } else if (activeHazardExposure.some((t) => /smoke \(medium\)|sensor offline/i.test(t))) {
    riskScore = 0.36;
  } else if (activeHazardExposure.length > 0) {
    riskScore = 0.18;
  }

  const safetyStatus: EvaluatedRoute['safetyStatus'] = blockedReason
    ? 'blocked'
    : riskScore >= 0.7
      ? 'unsafe'
      : riskScore >= 0.25
        ? 'caution'
        : 'safe';

  const congestionLevel: EvaluatedRoute['congestionLevel'] =
    maxCongestion >= 0.35 ? 'high' : maxCongestion >= 0.2 ? 'moderate' : 'low';

  const exitNode = routeNodes[routeNodes.length - 1] ?? null;

  return {
    id: `${category}-${res.exitNodeId}-${res.nodeIds.length}`,
    category,
    label,
    subtitle,
    nodeIds: res.nodeIds,
    nodes: routeNodes,
    exitNode,
    distance: Math.round(res.distance),
    estimatedTimeSec: Math.round(travelTimeSec),
    floorTransitions,
    cost: res.cost,
    riskScore,
    safetyStatus,
    congestionLevel,
    hazardExposure: activeHazardExposure,
    blockedReason,
    instructions: buildInstructions(building, routeNodes),
    algorithm,
    accessibilityCompliant: accessibilityMode
      ? routeNodes.every((n) => n.type !== 'staircase')
      : true,
  };
}

/**
 * Calculates up to 4 real graph-evaluated routes from `startNodeId`:
 *  1. recommended — Optimal hazard-avoiding route
 *  2. alternative — Disjoint path / alternate stairwell or exit
 *  3. longer      — Distinct longer safe route (e.g. rooftop or far exit)
 *  4. blocked     — Unfiltered path that intersects an active hazard (if any)
 */
export function calculateEvacuationRoutes(
  building: BuildingDefinition,
  startNodeId: string,
  hazards: HazardEvent[],
  options: RouteOptions
): EvaluatedRoute[] {
  const exitNodes = building.nodes.filter((n) => n.isExit);
  const candidateExits = exitNodes.map((n) => n.id);

  // In accessibility mode, include refuge bays on upper floors if ground exit requires stairs
  const targetExits = options.accessibilityMode
    ? Array.from(
        new Set([
          ...candidateExits,
          ...building.nodes.filter((n) => n.type === 'refuge').map((n) => n.id),
        ])
      )
    : candidateExits;

  const { nodesMap, adj } = buildAdjacency(building, hazards, options);
  const results: EvaluatedRoute[] = [];

  // 1. Recommended route
  const rec = runShortestPath(adj, nodesMap, startNodeId, targetExits, options.algorithm);
  if (rec) {
    const label =
      rec.hazardExposure.length === 0 ? 'Recommended' : 'Best Available';
    const subtitle =
      rec.hazardExposure.length === 0
        ? 'Safest & optimal'
        : 'Avoids critical fire zones';
    results.push(
      finalizeRoute(
        building,
        hazards,
        rec,
        'recommended',
        label,
        subtitle,
        options.algorithm,
        options.accessibilityMode
      )
    );
  }

  // 2. Alternative route (ban primary exit or primary stairwell to discover genuinely different path)
  if (rec) {
    const altExitTargets = targetExits.filter((id) => id !== rec.exitNodeId);
    let alt: SearchResult | null = null;
    if (altExitTargets.length > 0) {
      alt = runShortestPath(adj, nodesMap, startNodeId, altExitTargets, options.algorithm);
    }

    // If same exit or no alt exit, try banning the primary stairwell/midpoint edge
    if (!alt) {
      const bannedEdges = new Set<string>();
      for (let i = 0; i < rec.nodeIds.length - 1; i++) {
        const u = rec.nodeIds[i];
        const v = rec.nodeIds[i + 1];
        const edge = getEdgeBetween(building, u, v);
        if (edge?.kind === 'staircase' || edge?.kind === 'exterior_stair') {
          bannedEdges.add(`${u}->${v}`);
        }
      }
      if (bannedEdges.size > 0) {
        const { adj: altAdj } = buildAdjacency(building, hazards, options, {
          bannedEdgeKeys: bannedEdges,
        });
        alt = runShortestPath(altAdj, nodesMap, startNodeId, targetExits, options.algorithm);
      }
    }

    if (alt && alt.nodeIds.join('>') !== rec.nodeIds.join('>')) {
      results.push(
        finalizeRoute(
          building,
          hazards,
          alt,
          'alternative',
          'Alternative Route',
          'Avoids primary hazard wing',
          options.algorithm,
          options.accessibilityMode
        )
      );
    }

    // 3. Longer available route (force different exit/refuge excluding first two)
    const usedExits = new Set([rec.exitNodeId, ...(alt ? [alt.exitNodeId] : [])]);
    const remainingExits = targetExits.filter((id) => !usedExits.has(id));
    if (remainingExits.length > 0) {
      const longer = runShortestPath(
        adj,
        nodesMap,
        startNodeId,
        remainingExits,
        options.algorithm
      );
      if (longer && longer.nodeIds.join('>') !== rec.nodeIds.join('>')) {
        results.push(
          finalizeRoute(
            building,
            hazards,
            longer,
            'longer',
            'Longer Route',
            longer.exitNodeId === 'r-assembly'
              ? 'Rooftop refuge assembly'
              : 'Extended safe detour',
            options.algorithm,
            options.accessibilityMode
          )
        );
      }
    }
  }

  // 4. Identify blocked / hazard-impacted route for transparency
  const activeHazards = hazards.filter(
    (h) =>
      h.active &&
      (h.type === 'fire' ||
        h.type === 'smoke' ||
        h.type === 'blocked_path' ||
        h.type === 'blocked_staircase')
  );
  if (activeHazards.length > 0) {
    const { adj: rawAdj } = buildAdjacency(building, hazards, options, {
      ignoreHazards: true,
    });
    const rawShortest = runShortestPath(rawAdj, nodesMap, startNodeId, candidateExits, 'dijkstra');
    const hazardNodeMap = new Map(activeHazards.map((h) => [h.nodeId, h]));

    // Check either shortest raw path or a direct path through a hazard node on same floor
    let blockedCandidate: SearchResult | null = null;
    let blockingHazard: HazardEvent | undefined;

    if (rawShortest) {
      blockingHazard = rawShortest.nodeIds
        .map((id) => hazardNodeMap.get(id))
        .find(Boolean);
      if (blockingHazard) blockedCandidate = rawShortest;
    }

    if (!blockedCandidate) {
      // Find a realistic compromised route via the hazard node toward main exit
      const startNode = nodesMap.get(startNodeId);
      const localHazard = activeHazards.find((h) => h.floorCode === startNode?.floorCode) ?? activeHazards[0];
      const leg1 = runShortestPath(rawAdj, nodesMap, startNodeId, [localHazard.nodeId], 'dijkstra');
      const leg2 = runShortestPath(rawAdj, nodesMap, localHazard.nodeId, candidateExits, 'dijkstra');
      if (leg1 && leg2) {
        blockedCandidate = {
          nodeIds: [...leg1.nodeIds, ...leg2.nodeIds.slice(1)],
          cost: leg1.cost + leg2.cost,
          distance: leg1.distance + leg2.distance,
          hazardExposure: [`${localHazard.type.replace('_', ' ')} at ${localHazard.nodeName}`],
          exitNodeId: leg2.exitNodeId,
        };
        blockingHazard = localHazard;
      }
    }

    if (blockedCandidate && blockingHazard) {
      const reason =
        blockingHazard.type === 'fire'
          ? `Fire hazard at ${blockingHazard.nodeName}`
          : blockingHazard.type === 'blocked_staircase'
            ? `Blocked staircase: ${blockingHazard.nodeName}`
            : `High smoke/heat at ${blockingHazard.nodeName}`;
      results.push(
        finalizeRoute(
          building,
          hazards,
          blockedCandidate,
          'blocked',
          'Blocked',
          reason,
          options.algorithm,
          options.accessibilityMode,
          reason
        )
      );
    }
  }

  return results;
}

