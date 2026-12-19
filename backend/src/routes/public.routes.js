/**
 * Public Building Search Routes
 * STRICTLY returns only APPROVED buildings — draft/unverified buildings remain private.
 */
const express = require('express');
const ownerBuildingService = require('../services/ownerBuilding.service');
const { successResponse } = require('../utils/response');

const router = express.Router();

router.get('/buildings/search', (req, res) => {
  const results = ownerBuildingService.searchPublicBuildings({
    q: req.query.q || '',
    city: req.query.city || '',
    category: req.query.category || '',
  });
  res.status(200).json(successResponse(results));
});

router.get('/buildings/:id', (req, res) => {
  const b = ownerBuildingService.getBuildingById(req.params.id);
  if (!b || b.status !== 'approved') {
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Approved building not found' },
    });
  }
  // Never expose private owner email/phone or ownership verification documents publicly
  const publicProfile = {
    id: b.id,
    name: b.name,
    address: b.address,
    city: b.city,
    category: b.category,
    floorsCount: b.floors.length,
    floors: b.floors.map((f) => ({
      id: f.id,
      code: f.code,
      name: f.name,
      level: f.level,
      heightMeters: f.heightMeters,
      elementsCount: f.elements.length,
    })),
    mapAvailable: b.mapAvailable,
    verificationStatus: b.status,
    emergencyStatus: b.emergencyStatus,
    description: b.description,
    publishedAt: b.publishedAt,
  };
  return res.status(200).json(successResponse(publicProfile));
});

module.exports = router;
