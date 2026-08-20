/**
 * Hazard Routes
 */
const express = require('express');
const hazardController = require('../controllers/hazard.controller');
const { validateHazardCreation } = require('../middleware/validation.middleware');

const router = express.Router();

router.get('/', hazardController.getAllHazards);
router.get('/:id', hazardController.getHazardById);
router.post('/', validateHazardCreation, hazardController.createHazard);
router.patch('/:id', hazardController.updateHazard);
router.delete('/:id', hazardController.deleteHazard);

module.exports = router;
