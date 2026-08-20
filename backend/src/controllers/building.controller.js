/**
 * Building & Floor Controller
 */
const buildingService = require('../services/building.service');
const { successResponse } = require('../utils/response');

const getAllBuildings = (req, res, next) => {
  try {
    const buildings = buildingService.getAllBuildings();
    res.status(200).json(successResponse(buildings));
  } catch (err) {
    next(err);
  }
};

const getBuildingById = (req, res, next) => {
  try {
    const building = buildingService.getBuildingById(req.params.id);
    res.status(200).json(successResponse(building));
  } catch (err) {
    next(err);
  }
};

const createBuilding = (req, res, next) => {
  try {
    const building = buildingService.createBuilding(req.body);
    res.status(201).json(successResponse(building));
  } catch (err) {
    next(err);
  }
};

const updateBuilding = (req, res, next) => {
  try {
    const building = buildingService.updateBuilding(req.params.id, req.body);
    res.status(200).json(successResponse(building));
  } catch (err) {
    next(err);
  }
};

const deleteBuilding = (req, res, next) => {
  try {
    buildingService.deleteBuilding(req.params.id);
    res.status(200).json(successResponse(null, 'Building deleted successfully'));
  } catch (err) {
    next(err);
  }
};

const getFloorsByBuilding = (req, res, next) => {
  try {
    const floors = buildingService.getFloorsByBuilding(req.params.buildingId);
    res.status(200).json(successResponse(floors));
  } catch (err) {
    next(err);
  }
};

const getFloorById = (req, res, next) => {
  try {
    const floor = buildingService.getFloorById(req.params.id);
    res.status(200).json(successResponse(floor));
  } catch (err) {
    next(err);
  }
};

const createFloor = (req, res, next) => {
  try {
    const floor = buildingService.createFloor(req.params.buildingId, req.body);
    res.status(201).json(successResponse(floor));
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getAllBuildings,
  getBuildingById,
  createBuilding,
  updateBuilding,
  deleteBuilding,
  getFloorsByBuilding,
  getFloorById,
  createFloor
};
