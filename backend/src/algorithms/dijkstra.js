/**
 * Dijkstra Shortest Path Algorithm
 */

/**
 * Executes Dijkstra's algorithm to find the safest/shortest path to any target exit node.
 * 
 * @param {Map<string, Array>} adjacencyList - Map of node ID to neighboring edges
 * @param {Map<string, object>} nodesMap - Map of node ID to Node objects
 * @param {string} startNodeId - Evacuation starting node ID
 * @param {Set<string>|Array<string>} targetExitNodeIds - Candidate exit node IDs
 * @returns {object|null} Path result or null if no route is found
 */
function findDijkstraRoute(adjacencyList, nodesMap, startNodeId, targetExitNodeIds) {
  const exitSet = new Set(targetExitNodeIds);

  if (!nodesMap.has(startNodeId)) {
    return null;
  }

  const distances = new Map();
  const times = new Map();
  const physicalDistances = new Map();
  const previous = new Map();
  const visited = new Set();

  nodesMap.forEach((_, id) => {
    distances.set(id, Infinity);
    times.set(id, 0);
    physicalDistances.set(id, 0);
    previous.set(id, null);
  });

  distances.set(startNodeId, 0);

  const unvisitedNodes = new Set(nodesMap.keys());

  while (unvisitedNodes.size > 0) {
    // Select unvisited node with smallest distance
    let current = null;
    let minDistance = Infinity;

    for (const nodeId of unvisitedNodes) {
      if (distances.get(nodeId) < minDistance) {
        minDistance = distances.get(nodeId);
        current = nodeId;
      }
    }

    if (!current || minDistance === Infinity) {
      break; // Remaining nodes are unreachable
    }

    unvisitedNodes.delete(current);
    visited.add(current);

    // If we reached an exit, check if it's the best option or if we can stop
    if (exitSet.has(current)) {
      // Since Dijkstra visits nodes in order of increasing cost,
      // the first exit extracted is guaranteed to be optimal!
      return reconstructPath(current, previous, physicalDistances, times, distances);
    }

    const neighbors = adjacencyList.get(current) || [];
    for (const neighbor of neighbors) {
      if (visited.has(neighbor.nodeId)) continue;

      const altCost = distances.get(current) + neighbor.weight;
      if (altCost < distances.get(neighbor.nodeId)) {
        distances.set(neighbor.nodeId, altCost);
        physicalDistances.set(neighbor.nodeId, physicalDistances.get(current) + neighbor.distance);
        times.set(neighbor.nodeId, times.get(current) + neighbor.travelTime);
        previous.set(neighbor.nodeId, current);
      }
    }
  }

  return null; // No route to any exit found
}

function reconstructPath(targetNodeId, previous, physicalDistances, times, distances) {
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
    cost: distances.get(targetNodeId)
  };
}

module.exports = {
  findDijkstraRoute
};
