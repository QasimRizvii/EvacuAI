/**
 * Evacuation Service
 * 
 * Orchestration layer for building evacuation routing.
 * Translates backend data models into AI requests, coordinates with the
 * Python AI Evacuation Service, and normalizes rich 3D waypoints for frontend clients.
 */

const store = require('../data/store');
const aiService = require('./ai.service');
const {
  mapBuildingToAiBuilding,
  mapHazardsToAiHazards,
  mapOccupancyToAiOccupancy
} = require('./ai-building.mapper');
const graphService = require('./graph.service');
const { findDijkstraRoute } = require('../algorithms/dijkstra');
const { findAStarRoute } = require('../algorithms/a-star');
const { evaluateRouteRisk } = require('../algorithms/route-risk');
const Hazard = require('../models/hazard.model');
const logger = require('../utils/logger');

class EvacuationService {
  /**
   * Calculates optimal evacuation route from a start node to available building exits.
   * 
   * @param {object} params
   * @param {string} params.buildingId
   * @param {string} params.startNodeId
   * @param {string} [params.algorithm='astar']
   * @param {Array<object>} [params.hazards] - Optional transient hazards array
   * @param {Array<object>} [params.occupancy] - Optional crowd occupancy data
   * @returns {Promise<object>} Evacuation route details with 3D waypoints
   */
  async calculateRoute({ buildingId, startNodeId, algorithm = 'astar', hazards = null, occupancy = [] }) {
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

    // Normalize algorithm name
    const normAlgo = (String(algorithm).toLowerCase() === 'dijkstra') ? 'dijkstra' : 'astar';
    const useAi = process.env.USE_AI_SERVICE !== 'false';

    // 5. Attempt Python AI Service Execution
    if (useAi) {
      try {
        const aiBuildingData = mapBuildingToAiBuilding(buildingId);
        const aiHazardsData = mapHazardsToAiHazards(activeHazardsList);
        const aiOccupancyData = mapOccupancyToAiOccupancy(occupancy);

        const aiResponse = await aiService.calculateEvacuationRoute({
          building: aiBuildingData,
          startNode: startNodeId,
          exits: candidateExitNodeIds,
          hazards: aiHazardsData,
          occupancy: aiOccupancyData,
          algorithm: normAlgo
        });

        if (aiResponse && aiResponse.success && aiResponse.recommendedRoute) {
          const recRoute = aiResponse.recommendedRoute;
          const matchingExit = buildingExits.find(x => x.nodeId === aiResponse.selectedExit || x.nodeId === recRoute.exitNode);

          // Map risk score to qualitative string for backward compatibility
          let riskLabel = 'low';
          if (recRoute.riskScore > 0.6) riskLabel = 'high';
          else if (recRoute.riskScore > 0.3) riskLabel = 'medium';

          // Build detailed backward-compatible node list
          const detailedRoute = recRoute.nodes.map(nodeId => {
            const nodeObj = store.getNodeById(nodeId);
            return {
              nodeId: nodeObj ? nodeObj.id : nodeId,
              floorId: nodeObj ? nodeObj.floorId : null,
              type: nodeObj ? nodeObj.type : 'room',
              name: nodeObj ? nodeObj.name : nodeId,
              x: nodeObj ? nodeObj.x : 0,
              y: nodeObj ? nodeObj.y : 0,
              z: nodeObj ? nodeObj.z : 0
            };
          });

          return {
            route: detailedRoute,
            nodeIds: recRoute.nodes,
            distance: recRoute.distance,
            estimatedTime: Math.round((recRoute.distance / 1.3) * 10) / 10,
            risk: riskLabel,
            exit: matchingExit ? matchingExit.id : (aiResponse.selectedExit || recRoute.exitNode),
            exitNodeId: aiResponse.selectedExit || recRoute.exitNode,
            algorithm: normAlgo === 'astar' ? 'a-star' : 'dijkstra',
            // Rich AI extensions for 3D digital twin
            aiPowered: true,
            waypoints: recRoute.waypoints || [],
            steps: recRoute.steps || [],
            cost: recRoute.cost,
            riskScore: recRoute.riskScore,
            hazardsAvoided: recRoute.hazardsAvoided || [],
            reason: aiResponse.reason,
            alternativeRoutes: aiResponse.alternativeRoutes || []
          };
        }

        // If AI explicitly returned no route
        const err = new Error(aiResponse?.error?.message || 'No safe evacuation route is available');
        err.statusCode = 404;
        err.code = 'ROUTE_NOT_FOUND';
        throw err;
      } catch (aiErr) {
        // If it's a specific route not found or validation error, re-throw immediately
        if (aiErr.code === 'ROUTE_NOT_FOUND' || aiErr.code === 'INVALID_START_NODE') {
          throw aiErr;
        }

        const allowFallback = process.env.USE_LOCAL_FALLBACK === 'true';
        if (!allowFallback) {
          logger.error(`[EvacuationService] AI routing failed: ${aiErr.message}`);
          throw aiErr;
        }

        logger.warn(`[EvacuationService] AI service unavailable (${aiErr.message}), falling back to local JS algorithms.`);
      }
    }

    // 6. Local Fallback Routing (Only when explicitly enabled or AI is disabled)
    logger.info(`[EvacuationService] Running local graph algorithm: ${normAlgo}`);
    const { nodesMap, adjacencyList } = graphService.buildGraph(buildingId, activeHazardsList);

    let result = null;
    if (normAlgo === 'astar') {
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
      algorithm: normAlgo === 'astar' ? 'a-star' : 'dijkstra',
      aiPowered: false
    };
  }

  /**
   * Recalculates route using latest stored hazard state
   */
  async recalculateRoute(params) {
    return await this.calculateRoute({ ...params, hazards: null });
  }
}

module.exports = new EvacuationService();
