/**
 * Building & Floor Routes
 */
const express = require('express');
const buildingController = require('../controllers/building.controller');
const { validateBuildingCreation } = require('../middleware/validation.middleware');

const router = express.Router();

// Building Endpoints
router.get('/buildings', buildingController.getAllBuildings);
router.get('/buildings/:id', buildingController.getBuildingById);
router.post('/buildings', validateBuildingCreation, buildingController.createBuilding);
router.put('/buildings/:id', buildingController.updateBuilding);
router.delete('/buildings/:id', buildingController.deleteBuilding);

// Nested Building Floor Endpoints
router.get('/buildings/:buildingId/floors', buildingController.getFloorsByBuilding);
router.post('/buildings/:buildingId/floors', buildingController.createFloor);

// Standalone Floor Endpoint
router.get('/floors/:id', buildingController.getFloorById);

module.exports = router;
