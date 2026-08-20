/**
 * Building & Floor Service
 */
const store = require('../data/store');
const Building = require('../models/building.model');
const Floor = require('../models/floor.model');

class BuildingService {
  getAllBuildings() {
    return store.getAllBuildings();
  }

  getBuildingById(id) {
    const building = store.getBuildingById(id);
    if (!building) {
      const err = new Error(`Building '${id}' not found`);
      err.statusCode = 404;
      err.code = 'BUILDING_NOT_FOUND';
      throw err;
    }
    return building;
  }

  createBuilding(data) {
    if (!data.id) {
      data.id = `building-${Date.now()}`;
    }
    const building = new Building(data);
    return store.saveBuilding(building.toJSON());
  }

  updateBuilding(id, updates) {
    const existing = this.getBuildingById(id);
    const updated = {
      ...existing,
      ...updates,
      id // preserve ID
    };
    return store.saveBuilding(updated);
  }

  deleteBuilding(id) {
    this.getBuildingById(id); // throws 404 if not found
    return store.deleteBuilding(id);
  }

  // --- Floor Methods ---
  getFloorsByBuilding(buildingId) {
    this.getBuildingById(buildingId); // ensure building exists
    return store.getFloorsByBuildingId(buildingId);
  }

  getFloorById(id) {
    const floor = store.getFloorById(id);
    if (!floor) {
      const err = new Error(`Floor '${id}' not found`);
      err.statusCode = 404;
      err.code = 'FLOOR_NOT_FOUND';
      throw err;
    }
    return floor;
  }

  createFloor(buildingId, floorData) {
    this.getBuildingById(buildingId);
    if (!floorData.id) {
      floorData.id = `floor-${Date.now()}`;
    }
    floorData.buildingId = buildingId;
    const floor = new Floor(floorData);
    const savedFloor = store.saveFloor(floor.toJSON());

    // Save associated nodes if provided
    if (Array.isArray(floorData.nodes)) {
      floorData.nodes.forEach(n => store.saveNode({ ...n, floorId: savedFloor.id }));
    }
    // Save associated edges if provided
    if (Array.isArray(floorData.edges)) {
      floorData.edges.forEach(e => store.saveEdge(e));
    }

    return savedFloor;
  }
}

module.exports = new BuildingService();
