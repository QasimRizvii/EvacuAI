/**
 * Floorplan Controller
 * 
 * Proxies floorplan detection payloads to the Python AI Floorplan Parser
 * and optionally stores the resulting digital twin in the backend repository.
 */

const aiService = require('../services/ai.service');
const store = require('../data/store');
const Building = require('../models/building.model');
const Floor = require('../models/floor.model');
const Node = require('../models/node.model');
const Edge = require('../models/edge.model');
const Exit = require('../models/exit.model');
const { successResponse } = require('../utils/response');
const logger = require('../utils/logger');

const parseFloorplan = async (req, res, next) => {
  try {
    const payload = req.body;
    const { saveToStore = true } = payload;

    const aiResult = await aiService.parseFloorplan(payload);

    if (aiResult && aiResult.success && aiResult.building && saveToStore) {
      const bldgData = aiResult.building;
      
      // 1. Save Building
      const floorIds = (bldgData.floors || []).map(f => f.floorId || `floor-${f.floorNumber || 1}`);
      const building = new Building({
        id: bldgData.id,
        name: bldgData.name || 'Parsed Floorplan Building',
        floors: floorIds
      });
      store.saveBuilding(building.toJSON());

      // 2. Save Floors, Nodes, Exits
      const nodes = bldgData.nodes || [];
      const nodeFloorMap = {};

      (bldgData.floors || []).forEach(f => {
        const floorId = f.floorId || `floor-${f.floorNumber || 1}`;
        const floorObj = new Floor({
          id: floorId,
          buildingId: bldgData.id,
          name: f.name || `Floor ${f.floorNumber || 1}`,
          level: f.floorNumber || 1
        });
        store.saveFloor(floorObj.toJSON());

        (f.nodes || []).forEach(n => {
          nodeFloorMap[n.id] = floorId;
        });
      });

      nodes.forEach(n => {
        const floorId = nodeFloorMap[n.id] || (n.metadata && n.metadata.floorId) || (n.floor ? `floor-${n.floor}` : floorIds[0] || 'floor-1');
        
        let nodeType = n.type || 'room';
        if (nodeType === 'stair') nodeType = 'staircase';

        const nodeObj = new Node({
          id: n.id,
          floorId: floorId,
          type: nodeType,
          name: n.name || n.id,
          x: n.x || 0,
          y: n.y || 0,
          z: n.z || 0
        });
        store.saveNode(nodeObj.toJSON());

        // If exit, register as Exit model
        if (n.type === 'exit') {
          const exitObj = new Exit({
            id: `exit-${n.id}`,
            nodeId: n.id,
            type: 'emergency_exit',
            floorId: floorId
          });
          store.saveExit(exitObj.toJSON());
        }
      });

      // 3. Save Connections as Edges
      (bldgData.connections || []).forEach((c, idx) => {
        const edgeObj = new Edge({
          id: c.metadata?.edgeId || `edge-${c.source}-${c.target}-${idx}`,
          from: c.source,
          to: c.target,
          distance: c.distance || 1.0,
          travelTime: Math.round((c.distance || 1.0) / 1.3),
          bidirectional: c.bidirectional !== false
        });
        store.saveEdge(edgeObj.toJSON());
      });

      logger.info(`[FloorplanController] Saved parsed digital twin '${bldgData.id}' to in-memory store.`);
    }

    res.status(200).json(successResponse(aiResult));
  } catch (err) {
    next(err);
  }
};

module.exports = {
  parseFloorplan
};
