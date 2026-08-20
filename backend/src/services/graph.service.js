/**
 * Graph Service
 * Builds navigable graphs from building structure and dynamic hazard data.
 */
const store = require('../data/store');

class GraphService {
  /**
   * Computes penalty cost for a node/edge based on active hazards
   * @param {string} nodeId 
   * @param {string} edgeId 
   * @param {Array<object>} activeHazards 
   * @returns {number} penalty cost (Infinity if blocked)
   */
  calculateHazardPenalty(nodeId, edgeId, activeHazards = []) {
    let penalty = 0;

    for (const hazard of activeHazards) {
      if (!hazard.active) continue;

      const isTargetNode = hazard.nodeId && hazard.nodeId === nodeId;
      const isTargetEdge = hazard.edgeId && hazard.edgeId === edgeId;

      if (isTargetNode || isTargetEdge) {
        if (hazard.type === 'blocked_path' || hazard.severity === 'critical') {
          return Infinity; // Non-traversable
        }

        switch (hazard.severity) {
          case 'high':
            penalty += 500;
            break;
          case 'medium':
            penalty += 150;
            break;
          case 'low':
            penalty += 30;
            break;
          default:
            penalty += 50;
        }
      }
    }

    return penalty;
  }

  /**
   * Builds an adjacency graph for a given building
   * @param {string} buildingId 
   * @param {Array<object>} customHazards - Optional active hazards override
   * @returns {object} { nodesMap, adjacencyList }
   */
  buildGraph(buildingId, customHazards = null) {
    const building = store.getBuildingById(buildingId);
    if (!building) {
      throw new Error(`Building with ID ${buildingId} not found`);
    }

    const nodes = store.getNodesByBuildingId(buildingId);
    const edges = store.getAllEdges().filter(e => {
      // Keep edge if both nodes belong to building
      const fromNode = store.getNodeById(e.from);
      const toNode = store.getNodeById(e.to);
      return (
        fromNode &&
        toNode &&
        nodes.some(n => n.id === fromNode.id) &&
        nodes.some(n => n.id === toNode.id)
      );
    });

    const activeHazards = customHazards || store.getActiveHazardsByBuildingId(buildingId);

    const nodesMap = new Map();
    nodes.forEach(n => nodesMap.set(n.id, n));

    const adjacencyList = new Map();
    nodes.forEach(n => adjacencyList.set(n.id, []));

    // Map hazards by node for fast check
    const blockedNodeIds = new Set();
    activeHazards.forEach(h => {
      if (h.active && (h.type === 'blocked_path' || h.severity === 'critical')) {
        if (h.nodeId) blockedNodeIds.add(h.nodeId);
      }
    });

    edges.forEach(edge => {
      if (edge.blocked) return; // Skip statically blocked edge
      if (blockedNodeIds.has(edge.from) || blockedNodeIds.has(edge.to)) return;

      const fromPenalty = this.calculateHazardPenalty(edge.from, edge.id, activeHazards);
      const toPenalty = this.calculateHazardPenalty(edge.to, edge.id, activeHazards);

      if (fromPenalty === Infinity || toPenalty === Infinity) return;

      const totalWeight = edge.distance + Math.max(fromPenalty, toPenalty);

      // Add forward edge
      if (adjacencyList.has(edge.from)) {
        adjacencyList.get(edge.from).push({
          nodeId: edge.to,
          edgeId: edge.id,
          distance: edge.distance,
          travelTime: edge.travelTime,
          weight: totalWeight
        });
      }

      // Add reverse edge if bidirectional
      if (edge.bidirectional !== false && adjacencyList.has(edge.to)) {
        adjacencyList.get(edge.to).push({
          nodeId: edge.from,
          edgeId: edge.id,
          distance: edge.distance,
          travelTime: edge.travelTime,
          weight: totalWeight
        });
      }
    });

    return {
      building,
      nodesMap,
      adjacencyList,
      activeHazards
    };
  }
}

module.exports = new GraphService();
