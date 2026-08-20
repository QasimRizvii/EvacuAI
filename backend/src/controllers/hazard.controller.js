/**
 * Hazard Controller
 */
const hazardService = require('../services/hazard.service');
const { successResponse } = require('../utils/response');

const getAllHazards = (req, res, next) => {
  try {
    const hazards = hazardService.getAllHazards();
    res.status(200).json(successResponse(hazards));
  } catch (err) {
    next(err);
  }
};

const getHazardById = (req, res, next) => {
  try {
    const hazard = hazardService.getHazardById(req.params.id);
    res.status(200).json(successResponse(hazard));
  } catch (err) {
    next(err);
  }
};

const createHazard = (req, res, next) => {
  try {
    const hazard = hazardService.createHazard(req.body);
    res.status(201).json(successResponse(hazard));
  } catch (err) {
    next(err);
  }
};

const updateHazard = (req, res, next) => {
  try {
    const hazard = hazardService.updateHazard(req.params.id, req.body);
    res.status(200).json(successResponse(hazard));
  } catch (err) {
    next(err);
  }
};

const deleteHazard = (req, res, next) => {
  try {
    hazardService.deleteHazard(req.params.id);
    res.status(200).json(successResponse(null, 'Hazard deleted successfully'));
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getAllHazards,
  getHazardById,
  createHazard,
  updateHazard,
  deleteHazard
};
