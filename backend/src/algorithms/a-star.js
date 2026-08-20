/**
 * A* Pathfinding Algorithm
 */

/**
 * Calculates Euclidean heuristic distance from a node to the nearest exit node.
 * @param {object} node 
 * @param {Array<object>} exitNodes 
 * @returns {number} Min Euclidean distance heuristic
 */
function calculateHeuristic(node, exitNodes) {
  if (!node || !exitNodes || exitNodes.length === 0) return 0;

  let minDistance = Infinity;
  for (const exitNode of exitNodes) {
    const dx = (node.x || 0) - (exitNode.x || 0);
    const dy = (node.y || 0) - (exitNode.y || 0);
    const dz = (node.z || 0) - (exitNode.z || 0);
    const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (dist < minDistance) {
      minDistance = dist;
    }
  }

  return minDistance === Infinity ? 0 : minDistance;
}

/**
 * Executes A* algorithm to find optimal evacuation route to candidate exits.
 * 
 * @param {Map<string, Array>} adjacencyList - Map of node ID to neighboring edges
 * @param {Map<string, object>} nodesMap - Map of node ID to Node objects
 * @param {string} startNodeId - Evacuation starting node ID
 * @param {Set<string>|Array<string>} targetExitNodeIds - Candidate exit node IDs
 * @returns {object|null} Route result or null
 */
function findAStarRoute(adjacencyList, nodesMap, startNodeId, targetExitNodeIds) {
  const exitSet = new Set(targetExitNodeIds);
  const exitNodes = Array.from(exitSet)
    .map(id => nodesMap.get(id))
    .filter(Boolean);

  if (!nodesMap.has(startNodeId) || exitNodes.length === 0) {
    return null;
  }

  const openSet = new Set([startNodeId]);
  const gScore = new Map();
  const fScore = new Map();
  const times = new Map();
  const physicalDistances = new Map();
  const previous = new Map();

  nodesMap.forEach((_, id) => {
    gScore.set(id, Infinity);
    fScore.set(id, Infinity);
    times.set(id, 0);
    physicalDistances.set(id, 0);
    previous.set(id, null);
  });

  const startNode = nodesMap.get(startNodeId);
  gScore.set(startNodeId, 0);
  fScore.set(startNodeId, calculateHeuristic(startNode, exitNodes));

  while (openSet.size > 0) {
    // Get node in openSet with lowest fScore
    let current = null;
    let minF = Infinity;

    for (const nodeId of openSet) {
      if (fScore.get(nodeId) < minF) {
        minF = fScore.get(nodeId);
        current = nodeId;
      }
    }

    if (!current || minF === Infinity) {
      break;
    }

    if (exitSet.has(current)) {
      return reconstructPath(current, previous, physicalDistances, times, gScore);
    }

    openSet.delete(current);

    const neighbors = adjacencyList.get(current) || [];
    for (const neighbor of neighbors) {
      const tentativeG = gScore.get(current) + neighbor.weight;

      if (tentativeG < gScore.get(neighbor.nodeId)) {
        previous.set(neighbor.nodeId, current);
        gScore.set(neighbor.nodeId, tentativeG);
        physicalDistances.set(neighbor.nodeId, physicalDistances.get(current) + neighbor.distance);
        times.set(neighbor.nodeId, times.get(current) + neighbor.travelTime);

        const neighborNode = nodesMap.get(neighbor.nodeId);
        const h = calculateHeuristic(neighborNode, exitNodes);
        fScore.set(neighbor.nodeId, tentativeG + h);

        openSet.add(neighbor.nodeId);
      }
    }
  }

  return null;
}

function reconstructPath(targetNodeId, previous, physicalDistances, times, gScore) {
  const path = [];
  let curr = targetNodeId;

  while (curr !== null) {
    path.unshift(curr);
    curr = previous.get(curr);
  }

  return {
    path,
    exitNodeId: targetNodeId,
    distance: physicalDistances.get(targetNodeId),
    estimatedTime: times.get(targetNodeId),
    cost: gScore.get(targetNodeId)
  };
}

module.exports = {
  findAStarRoute
};
