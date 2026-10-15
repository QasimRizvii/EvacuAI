/**
 * Floorplan Routes
 */
const express = require('express');
const floorplanController = require('../controllers/floorplan.controller');

const router = express.Router();

router.post('/parse', floorplanController.parseFloorplan);

module.exports = router;
