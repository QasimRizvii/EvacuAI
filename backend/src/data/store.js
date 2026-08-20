/**
 * In-Memory Data Store for EvacuAI Backend
 */
const getSampleData = require('./sampleData');

class DataStore {
  constructor() {
    this.reset();
  }

  reset() {
    const sample = getSampleData();
    this.buildings = new Map(sample.buildings.map(b => [b.id, { ...b }]));
    this.floors = new Map(sample.floors.map(f => [f.id, { ...f }]));
    this.nodes = new Map(sample.nodes.map(n => [n.id, { ...n }]));
    this.edges = new Map(sample.edges.map(e => [e.id, { ...e }]));
    this.exits = new Map(sample.exits.map(x => [x.id, { ...x }]));
    this.hazards = new Map(sample.hazards.map(h => [h.id, { ...h }]));
  }

  // --- Buildings ---
  getAllBuildings() {
    return Array.from(this.buildings.values());
  }

  getBuildingById(id) {
    return this.buildings.get(id) || null;
  }

  saveBuilding(building) {
    this.buildings.set(building.id, building);
    return building;
  }

  deleteBuilding(id) {
    return this.buildings.delete(id);
  }

  // --- Floors ---
  getAllFloors() {
    return Array.from(this.floors.values());
  }

  getFloorById(id) {
    return this.floors.get(id) || null;
  }

  getFloorsByBuildingId(buildingId) {
    return Array.from(this.floors.values()).filter(f => f.buildingId === buildingId);
  }

  saveFloor(floor) {
    this.floors.set(floor.id, floor);
    // Link floor ID to building if not present
    const building = this.getBuildingById(floor.buildingId);
    if (building && !building.floors.includes(floor.id)) {
      building.floors.push(floor.id);
    }
    return floor;
  }

  deleteFloor(id) {
    const floor = this.getFloorById(id);
    if (floor) {
      const building = this.getBuildingById(floor.buildingId);
      if (building) {
        building.floors = building.floors.filter(fId => fId !== id);
      }
    }
    return this.floors.delete(id);
  }

  // --- Nodes ---
  getAllNodes() {
    return Array.from(this.nodes.values());
  }

  getNodeById(id) {
    return this.nodes.get(id) || null;
  }

  getNodesByFloorId(floorId) {
    return Array.from(this.nodes.values()).filter(n => n.floorId === floorId);
  }

  getNodesByBuildingId(buildingId) {
    const floorIds = this.getFloorsByBuildingId(buildingId).map(f => f.id);
    return Array.from(this.nodes.values()).filter(n => floorIds.includes(n.floorId));
  }

  saveNode(node) {
    this.nodes.set(node.id, node);
    return node;
  }

  // --- Edges ---
  getAllEdges() {
    return Array.from(this.edges.values());
  }

  getEdgeById(id) {
    return this.edges.get(id) || null;
  }

  saveEdge(edge) {
    this.edges.set(edge.id, edge);
    return edge;
  }

  // --- Exits ---
  getAllExits() {
    return Array.from(this.exits.values());
  }

  getExitById(id) {
    return this.exits.get(id) || null;
  }

  getExitsByBuildingId(buildingId) {
    const floorIds = this.getFloorsByBuildingId(buildingId).map(f => f.id);
    return Array.from(this.exits.values()).filter(x => floorIds.includes(x.floorId));
  }

  saveExit(exit) {
    this.exits.set(exit.id, exit);
    return exit;
  }

  // --- Hazards ---
  getAllHazards() {
    return Array.from(this.hazards.values());
  }

  getHazardById(id) {
    return this.hazards.get(id) || null;
  }

  getActiveHazards() {
    return Array.from(this.hazards.values()).filter(h => h.active);
  }

  getActiveHazardsByBuildingId(buildingId) {
    const buildingNodes = this.getNodesByBuildingId(buildingId).map(n => n.id);
    return this.getActiveHazards().filter(h => 
      h.buildingId === buildingId || 
      (h.nodeId && buildingNodes.includes(h.nodeId))
    );
  }

  saveHazard(hazard) {
    this.hazards.set(hazard.id, hazard);
    return hazard;
  }

  deleteHazard(id) {
    return this.hazards.delete(id);
  }
}

const store = new DataStore();
module.exports = store;
