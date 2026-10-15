/**
 * AI Building & Hazard Data Mapper
 * 
 * Transforms backend models (Node, Edge, Floor, Exit, Hazard) into
 * validated schemas expected by the Python AI Service.
 */

const store = require('../data/store');

/**
 * Maps backend node type string to Python AI NodeType
 * @param {string} type 
 * @returns {string}
 */
function mapNodeType(type) {
  const normalized = String(type || '').toLowerCase();
  switch (normalized) {
    case 'staircase':
    case 'stairs':
      return 'stair';
    case 'room':
    case 'corridor':
    case 'door':
    case 'elevator':
    case 'ramp':
    case 'exit':
    case 'junction':
    case 'outdoor':
      return normalized;
    default:
      return 'room';
  }
}

/**
 * Maps backend hazard severity string or number to float [0.0, 1.0]
 * @param {string|number} severity 
 * @returns {number}
 */
function mapSeverity(severity) {
  if (typeof severity === 'number') {
    return Math.max(0.0, Math.min(1.0, severity));
  }
  const normalized = String(severity || '').toLowerCase();
  switch (normalized) {
    case 'low':
      return 0.25;
    case 'medium':
      return 0.50;
    case 'high':
      return 0.85;
    case 'critical':
      return 1.00;
    default:
      return 0.75;
  }
}

/**
 * Maps backend hazard type to Python AI HazardType
 * @param {string} type 
 * @returns {string}
 */
function mapHazardType(type) {
  const normalized = String(type || '').toLowerCase();
  switch (normalized) {
    case 'fire':
      return 'fire';
    case 'smoke':
      return 'smoke';
    case 'blocked_path':
    case 'blocked_door':
      return 'blocked_door';
    case 'structural_damage':
      return 'structural_damage';
    default:
      return 'other';
  }
}

/**
 * Converts a backend building into Python AI BuildingData schema
 * @param {string} buildingId 
 * @returns {object} BuildingData compatible with Python AI service
 */
function mapBuildingToAiBuilding(buildingId) {
  const building = store.getBuildingById(buildingId);
  if (!building) {
    throw new Error(`Building '${buildingId}' not found in data store`);
  }

  const floors = store.getFloorsByBuildingId(buildingId);
  const nodes = store.getNodesByBuildingId(buildingId);
  const floorIds = floors.map(f => f.id);

  // Map floors dictionary
  const floorLevelMap = {};
  floors.forEach(f => {
    floorLevelMap[f.id] = typeof f.level === 'number' ? f.level : 1;
  });

  // 1. Map Nodes
  const aiNodes = nodes.map(n => {
    const floorNum = floorLevelMap[n.floorId] !== undefined ? floorLevelMap[n.floorId] : 1;
    return {
      id: n.id,
      name: n.name || n.id,
      type: mapNodeType(n.type),
      x: Number(n.x) || 0.0,
      y: Number(n.y) || 0.0,
      z: n.z !== undefined ? Number(n.z) : null,
      floor: floorNum,
      metadata: {
        floorId: n.floorId
      }
    };
  });

  // 2. Map Edges to Connections
  const allEdges = store.getAllEdges();
  // Filter edges where both endpoints belong to this building
  const buildingNodeIds = new Set(nodes.map(n => n.id));
  const nodeObjMap = new Map(nodes.map(n => [n.id, n]));

  const relevantEdges = allEdges.filter(e => 
    buildingNodeIds.has(e.from) && buildingNodeIds.has(e.to)
  );

  const aiConnections = relevantEdges.map(e => {
    const fromNode = nodeObjMap.get(e.from);
    const toNode = nodeObjMap.get(e.to);

    let transitionType = 'horizontal';
    const isStairNode = (fromNode && (fromNode.type === 'staircase' || fromNode.type === 'stair')) ||
                        (toNode && (toNode.type === 'staircase' || toNode.type === 'stair'));
    const isInterFloor = fromNode && toNode && fromNode.floorId !== toNode.floorId;

    if (isStairNode || isInterFloor) {
      transitionType = 'stairs';
    } else if (fromNode && fromNode.type === 'elevator' && toNode && toNode.type === 'elevator') {
      transitionType = 'elevator';
    }

    return {
      source: e.from,
      target: e.to,
      distance: Number(e.distance) || 1.0,
      transitionType: transitionType,
      bidirectional: e.bidirectional !== false,
      accessible: !e.blocked,
      metadata: {
        edgeId: e.id,
        travelTime: e.travelTime
      }
    };
  });

  // 3. Structure FloorsData
  const aiFloors = floors.map(f => {
    const floorNodes = aiNodes.filter(n => n.metadata && n.metadata.floorId === f.id);
    return {
      floorNumber: typeof f.level === 'number' ? f.level : 1,
      floorId: f.id,
      name: f.name || `Floor ${f.level || 1}`,
      nodes: floorNodes,
      connections: []
    };
  });

  return {
    id: building.id,
    name: building.name || 'Building',
    floors: aiFloors,
    nodes: aiNodes,
    connections: aiConnections,
    metadata: {
      source: 'backend-datastore'
    }
  };
}

/**
 * Maps backend hazards into Python AI HazardData schema
 * @param {Array<object>} hazardsList 
 * @returns {Array<object>}
 */
function mapHazardsToAiHazards(hazardsList = []) {
  if (!Array.isArray(hazardsList)) return [];

  return hazardsList.map(h => ({
    type: mapHazardType(h.type),
    nodeId: h.nodeId || null,
    edgeId: h.edgeId || null,
    severity: mapSeverity(h.severity),
    confidence: h.confidence !== undefined ? Number(h.confidence) : 0.95,
    active: h.active !== false,
    metadata: {
      hazardId: h.id || null,
      floorId: h.floorId || null,
      buildingId: h.buildingId || null
    }
  }));
}

/**
 * Maps backend occupancy data into Python AI OccupancyData schema
 * @param {Array<object>} occupancyList 
 * @returns {Array<object>}
 */
function mapOccupancyToAiOccupancy(occupancyList = []) {
  if (!Array.isArray(occupancyList)) return [];

  return occupancyList.map(o => ({
    nodeId: o.nodeId,
    personCount: Number(o.personCount || o.count || 0),
    confidence: o.confidence !== undefined ? Number(o.confidence) : 1.0,
    metadata: o.metadata || {}
  }));
}

module.exports = {
  mapBuildingToAiBuilding,
  mapHazardsToAiHazards,
  mapOccupancyToAiOccupancy,
  mapNodeType,
  mapSeverity,
  mapHazardType
};
