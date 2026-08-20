/**
 * Evacuation Controller
 */
const evacuationService = require('../services/evacuation.service');
const { successResponse } = require('../utils/response');

const calculateRoute = (req, res, next) => {
  try {
    const routeResult = evacuationService.calculateRoute(req.body);
    res.status(200).json(successResponse(routeResult));
  } catch (err) {
    next(err);
  }
};

const recalculateRoute = (req, res, next) => {
  try {
    const routeResult = evacuationService.recalculateRoute(req.body);
    res.status(200).json(successResponse(routeResult));
  } catch (err) {
    next(err);
  }
};

module.exports = {
  calculateRoute,
  recalculateRoute
};
