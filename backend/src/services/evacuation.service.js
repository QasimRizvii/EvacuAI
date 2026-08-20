/**
 * Evacuation Service
 * Core business logic for route calculation, algorithm selection, and risk assessment.
 */
const store = require('../data/store');
const graphService = require('./graph.service');
const { findDijkstraRoute } = require('../algorithms/dijkstra');
const { findAStarRoute } = require('../algorithms/a-star');
const { evaluateRouteRisk } = require('../algorithms/route-risk');
const Hazard = require('../models/hazard.model');

class EvacuationService {
  /**
   * Calculates optimal evacuation route from a start node to available building exits.
   * 
   * @param {object} params
   * @param {string} params.buildingId
   * @param {string} params.startNodeId
   * @param {string} [params.algorithm='dijkstra']
   * @param {Array<object>} [params.hazards] - Optional transient hazards array
   * @returns {object} Evacuation route details
   */
  calculateRoute({ buildingId, startNodeId, algorithm = 'dijkstra', hazards = null }) {
    // 1. Verify building exists
    const building = store.getBuildingById(buildingId);
    if (!building) {
      const err = new Error(`Building '${buildingId}' not found`);
      err.statusCode = 404;
      err.code = 'BUILDING_NOT_FOUND';
      throw err;
    }

    // 2. Verify start node exists and belongs to building
    const startNode = store.getNodeById(startNodeId);
    if (!startNode) {
      const err = new Error(`Start node '${startNodeId}' not found`);
      err.statusCode = 404;
      err.code = 'NODE_NOT_FOUND';
      throw err;
    }

    const buildingNodes = store.getNodesByBuildingId(buildingId);
    if (!buildingNodes.some(n => n.id === startNodeId)) {
      const err = new Error(`Start node '${startNodeId}' does not belong to building '${buildingId}'`);
      err.statusCode = 400;
      err.code = 'INVALID_START_NODE';
      throw err;
    }

    // 3. Normalize hazards
    let activeHazardsList = [];
    if (Array.isArray(hazards)) {
      activeHazardsList = hazards.map(h => new Hazard(h).toJSON());
    } else {
      activeHazardsList = store.getActiveHazardsByBuildingId(buildingId);
    }

    // 4. Retrieve building exits
    const buildingExits = store.getExitsByBuildingId(buildingId);
    if (!buildingExits || buildingExits.length === 0) {
      const err = new Error(`No exits registered for building '${buildingId}'`);
      err.statusCode = 404;
      err.code = 'NO_EXITS_DEFINED';
      throw err;
    }

    const candidateExitNodeIds = buildingExits.map(x => x.nodeId);

    // 5. Build dynamic navigation graph
    const { nodesMap, adjacencyList } = graphService.buildGraph(buildingId, activeHazardsList);

    // 6. Execute requested algorithm
    const normAlgo = String(algorithm).toLowerCase() === 'a-star' || String(algorithm).toLowerCase() === 'astar' 
      ? 'a-star' 
      : 'dijkstra';

    let result = null;
    if (normAlgo === 'a-star') {
      result = findAStarRoute(adjacencyList, nodesMap, startNodeId, candidateExitNodeIds);
    } else {
      result = findDijkstraRoute(adjacencyList, nodesMap, startNodeId, candidateExitNodeIds);
    }

    if (!result || !result.path || result.path.length === 0) {
      const err = new Error('No safe evacuation route is available');
      err.statusCode = 404;
      err.code = 'ROUTE_NOT_FOUND';
      throw err;
    }

    // 7. Format rich output for 3D visualization
    const detailedRoute = result.path.map(nodeId => {
      const nodeObj = store.getNodeById(nodeId);
      return {
        nodeId: nodeObj.id,
        floorId: nodeObj.floorId,
        type: nodeObj.type,
        name: nodeObj.name,
        x: nodeObj.x,
        y: nodeObj.y,
        z: nodeObj.z
      };
    });

    const matchingExit = buildingExits.find(x => x.nodeId === result.exitNodeId);
    const riskLevel = evaluateRouteRisk(result.path, activeHazardsList);

    return {
      route: detailedRoute,
      nodeIds: result.path,
      distance: result.distance,
      estimatedTime: result.estimatedTime,
      risk: riskLevel,
      exit: matchingExit ? matchingExit.id : null,
      exitNodeId: result.exitNodeId,
      algorithm: normAlgo
    };
  }

  /**
   * Recalculates route using latest stored hazard state
   */
  recalculateRoute(params) {
    return this.calculateRoute({ ...params, hazards: null });
  }
}

module.exports = new EvacuationService();
