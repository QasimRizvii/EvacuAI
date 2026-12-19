/**
 * Owner Portal, Auth, Floor-Plan Upload & Audit Routes
 */
const express = require('express');
const authService = require('../services/auth.service');
const ownerBuildingService = require('../services/ownerBuilding.service');
const auditService = require('../services/audit.service');
const { successResponse } = require('../utils/response');

const router = express.Router();

function attachOptionalUser(req, _res, next) {
  req.user = authService.authenticateHeader(req.headers.authorization);
  next();
}

router.use(attachOptionalUser);

// Auth
router.post('/auth/register', (req, res, next) => {
  try {
    const result = authService.register(req.body);
    res.status(201).json(successResponse(result));
  } catch (err) {
    next(err);
  }
});

router.post('/auth/login', (req, res, next) => {
  try {
    const result = authService.login(req.body);
    res.status(200).json(successResponse(result));
  } catch (err) {
    next(err);
  }
});

router.get('/auth/me', (req, res) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      error: { code: 'UNAUTHORIZED', message: 'Authentication required' },
    });
  }
  return res.status(200).json(successResponse(req.user));
});

// Owner Buildings CRUD
router.get('/buildings', (req, res) => {
  const list = ownerBuildingService.listOwnerBuildings(req.user?.id, req.user?.role);
  res.status(200).json(successResponse(list));
});

router.get('/buildings/:id', (req, res) => {
  const b = ownerBuildingService.getBuildingById(req.params.id);
  if (!b) {
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Building not found' },
    });
  }
  return res.status(200).json(successResponse(b));
});

router.post('/buildings', (req, res, next) => {
  try {
    const created = ownerBuildingService.createBuilding(req.body, req.user);
    res.status(201).json(successResponse(created));
  } catch (err) {
    next(err);
  }
});

// Per-floor floor-plan upload & processing
router.post('/buildings/:id/floors/:floorId/upload', async (req, res, next) => {
  try {
    const result = await ownerBuildingService.uploadAndProcessFloorplan(
      req.params.id,
      req.params.floorId,
      req.body,
      req.user
    );
    res.status(200).json(successResponse(result));
  } catch (err) {
    next(err);
  }
});

// Owner verification editor updates
router.put('/buildings/:id/floors/:floorId/elements', (req, res, next) => {
  try {
    const result = ownerBuildingService.updateFloorElements(
      req.params.id,
      req.params.floorId,
      req.body,
      req.user
    );
    res.status(200).json(successResponse(result));
  } catch (err) {
    next(err);
  }
});

// Verification checklist + status transition (enforces approval gate)
router.patch('/buildings/:id/verify', (req, res, next) => {
  try {
    const updated = ownerBuildingService.updateChecklistAndStatus(
      req.params.id,
      req.body,
      req.user
    );
    res.status(200).json(successResponse(updated));
  } catch (err) {
    next(err);
  }
});

// Audit logs
router.get('/audit-logs', (req, res) => {
  const logs = auditService.list({
    limit: Number(req.query.limit) || 80,
    resourceId: req.query.resourceId || null,
  });
  res.status(200).json(successResponse(logs));
});

module.exports = router;
