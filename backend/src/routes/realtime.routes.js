/**
 * Real-Time Server-Sent Events Stream
 */
const express = require('express');
const realtimeService = require('../services/realtime.service');

const router = express.Router();

router.get('/stream', (_req, res) => {
  realtimeService.addClient(res);
});

router.get('/status', (_req, res) => {
  res.json({
    success: true,
    data: {
      connectedClients: realtimeService.getClientCount(),
      protocol: 'SSE',
    },
  });
});

module.exports = router;
