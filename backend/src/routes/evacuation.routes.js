/**
 * Evacuation Routes
 */
const express = require('express');
const evacuationController = require('../controllers/evacuation.controller');
const { validateEvacuationRequest } = require('../middleware/validation.middleware');

const router = express.Router();

router.post('/calculate', validateEvacuationRequest, evacuationController.calculateRoute);
router.post('/recalculate', validateEvacuationRequest, evacuationController.recalculateRoute);

module.exports = router;
