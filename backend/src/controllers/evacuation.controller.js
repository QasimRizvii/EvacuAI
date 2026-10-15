/**
 * Evacuation Controller
 */
const evacuationService = require('../services/evacuation.service');
const { successResponse } = require('../utils/response');

const calculateRoute = async (req, res, next) => {
  try {
    const routeResult = await evacuationService.calculateRoute(req.body);
    res.status(200).json(successResponse(routeResult));
  } catch (err) {
    next(err);
  }
};

const recalculateRoute = async (req, res, next) => {
  try {
    const routeResult = await evacuationService.recalculateRoute(req.body);
    res.status(200).json(successResponse(routeResult));
  } catch (err) {
    next(err);
  }
};

module.exports = {
  calculateRoute,
  recalculateRoute
};
