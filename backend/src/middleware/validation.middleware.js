/**
 * Request Validation Middleware
 */
const { errorResponse } = require('../utils/response');

const validateEvacuationRequest = (req, res, next) => {
  const { buildingId, startNodeId, algorithm, hazards } = req.body || {};

  if (!buildingId) {
    return res.status(400).json(errorResponse('INVALID_REQUEST', 'buildingId is required'));
  }

  if (!startNodeId) {
    return res.status(400).json(errorResponse('INVALID_REQUEST', 'startNodeId is required'));
  }

  if (algorithm) {
    const validAlgos = ['dijkstra', 'a-star', 'astar'];
    if (!validAlgos.includes(String(algorithm).toLowerCase())) {
      return res.status(400).json(
        errorResponse('INVALID_ALGORITHM', `Algorithm '${algorithm}' is not supported. Use 'dijkstra' or 'a-star'.`)
      );
    }
  }

  if (hazards !== undefined && hazards !== null) {
    if (!Array.isArray(hazards)) {
      return res.status(400).json(errorResponse('INVALID_HAZARDS', 'hazards must be an array of hazard objects'));
    }

    for (let i = 0; i < hazards.length; i++) {
      const h = hazards[i];
      if (!h || typeof h !== 'object') {
        return res.status(400).json(errorResponse('INVALID_HAZARD_FORMAT', `Hazard at index ${i} is invalid`));
      }
    }
  }

  next();
};

const validateBuildingCreation = (req, res, next) => {
  const { name } = req.body || {};
  if (!name || typeof name !== 'string' || name.trim() === '') {
    return res.status(400).json(errorResponse('INVALID_REQUEST', 'Building name is required'));
  }
  next();
};

const validateHazardCreation = (req, res, next) => {
  const { type, severity } = req.body || {};
  const validTypes = ['fire', 'smoke', 'blocked_path', 'structural_damage', 'other'];
  const validSeverities = ['low', 'medium', 'high', 'critical'];

  if (type && !validTypes.includes(type)) {
    return res.status(400).json(
      errorResponse('INVALID_HAZARD_TYPE', `Hazard type '${type}' is invalid. Allowed: ${validTypes.join(', ')}`)
    );
  }

  if (severity && !validSeverities.includes(severity)) {
    return res.status(400).json(
      errorResponse('INVALID_HAZARD_SEVERITY', `Hazard severity '${severity}' is invalid. Allowed: ${validSeverities.join(', ')}`)
    );
  }

  next();
};

module.exports = {
  validateEvacuationRequest,
  validateBuildingCreation,
  validateHazardCreation
};
