import assert from 'node:assert/strict';
import { COLLEGE_BUILDING } from '../src/data/collegeBuilding.ts';
import { calculateEvacuationRoutes } from '../src/services/routingEngine.ts';
import type { HazardEvent } from '../src/types/evacuation.ts';

function mkHazard(nodeId: string, type: HazardEvent['type'], severity: HazardEvent['severity']): HazardEvent {
  const node = COLLEGE_BUILDING.nodes.find((n) => n.id === nodeId)!;
  return {
    id: `t-${nodeId}-${type}`,
    buildingId: COLLEGE_BUILDING.id,
    floorId: node.floorId,
    floorCode: node.floorCode,
    nodeId: node.id,
    nodeName: node.name,
    type,
    severity,
    active: true,
    acknowledged: false,
    source: 'simulated',
    description: 'Unit test hazard',
    timestamp: new Date().toISOString(),
  };
}

let passed = 0;
function test(name: string, fn: () => void) {
  fn();
  passed++;
  console.log(`PASS: ${name}`);
}

test('Basic A* and Dijkstra find valid exit routes from 2F Conference Room 2A', () => {
  const astar = calculateEvacuationRoutes(COLLEGE_BUILDING, '2f-conf-2a', [], {
    algorithm: 'astar',
    accessibilityMode: false,
  });
  const dijkstra = calculateEvacuationRoutes(COLLEGE_BUILDING, '2f-conf-2a', [], {
    algorithm: 'dijkstra',
    accessibilityMode: false,
  });
  assert.ok(astar.length >= 2, 'Expected recommended + alternative routes');
  assert.equal(astar[0].category, 'recommended');
  assert.equal(dijkstra[0].category, 'recommended');
  assert.equal(astar[0].safetyStatus, 'safe');
  assert.ok(astar[0].exitNode?.isExit, 'Route must end at an exit or refuge');
});

test('Avoids confirmed critical fire in Chemistry Lab 201 and smoke in East Corridor', () => {
  const hazards = [
    mkHazard('2f-chem-lab', 'fire', 'critical'),
    mkHazard('2f-corr-e', 'smoke', 'high'),
  ];
  const routes = calculateEvacuationRoutes(COLLEGE_BUILDING, '2f-conf-2a', hazards, {
    algorithm: 'astar',
    accessibilityMode: false,
    avoidSmoke: true,
  });
  const rec = routes.find((r) => r.category === 'recommended')!;
  assert.ok(rec, 'Recommended route should exist');
  assert.ok(!rec.nodeIds.includes('2f-chem-lab'), 'Must never route through critical fire');
  assert.ok(!rec.nodeIds.includes('2f-corr-e'), 'Should avoid high smoke corridor');
});

test('Blocks North Stairwell and automatically reroutes through alternate stairwell', () => {
  const hazards = [
    mkHazard('2f-stair-n', 'blocked_staircase', 'critical'),
  ];
  const routes = calculateEvacuationRoutes(COLLEGE_BUILDING, '2f-conf-2a', hazards, {
    algorithm: 'astar',
    accessibilityMode: false,
  });
  const rec = routes.find((r) => r.category === 'recommended')!;
  assert.ok(rec, 'Should find alternate route');
  assert.ok(!rec.nodeIds.includes('2f-stair-n'), 'Must not use blocked North Stairwell');
  const blocked = routes.find((r) => r.category === 'blocked');
  assert.ok(blocked, 'Should surface a blocked route entry for transparency');
});

test('Locks out elevators during any active fire emergency', () => {
  const hazards = [mkHazard('2f-chem-lab', 'fire', 'critical')];
  const routes = calculateEvacuationRoutes(COLLEGE_BUILDING, '3f-faculty', hazards, {
    algorithm: 'dijkstra',
    accessibilityMode: false,
  });
  for (const r of routes.filter((x) => x.category !== 'blocked')) {
    assert.ok(
      !r.nodes.some((n) => n.type === 'elevator'),
      `Route ${r.label} must NOT use elevator during active fire`
    );
  }
});

test('Accessibility mode strictly excludes staircases and reaches accessible refuge/exit', () => {
  const hazards = [mkHazard('2f-chem-lab', 'fire', 'critical')];
  const routes = calculateEvacuationRoutes(COLLEGE_BUILDING, '2f-conf-2a', hazards, {
    algorithm: 'astar',
    accessibilityMode: true,
  });
  const rec = routes.find((r) => r.category === 'recommended')!;
  assert.ok(rec, 'Accessible route to refuge bay must exist');
  assert.ok(
    !rec.nodes.some((n) => n.type === 'staircase'),
    'Accessibility route must not include staircases'
  );
  assert.equal(rec.accessibilityCompliant, true);
});

test('Handles multiple simultaneous hazards safely', () => {
  const hazards = [
    mkHazard('2f-chem-lab', 'fire', 'critical'),
    mkHazard('2f-corr-c', 'smoke', 'critical'),
    mkHazard('2f-stair-n', 'blocked_staircase', 'critical'),
  ];
  const routes = calculateEvacuationRoutes(COLLEGE_BUILDING, '2f-class-202', hazards, {
    algorithm: 'astar',
    accessibilityMode: false,
  });
  for (const r of routes.filter((x) => x.category !== 'blocked')) {
    assert.ok(!r.nodeIds.includes('2f-chem-lab'));
    assert.ok(!r.nodeIds.includes('2f-corr-c'));
    assert.ok(!r.nodeIds.includes('2f-stair-n'));
  }
});

console.log(`\nAll ${passed} routing engine tests passed.`);

