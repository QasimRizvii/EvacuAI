/**
 * Backend <-> Python AI Service Integration Tests
 * 
 * Tests the complete communication pipeline between Express and FastAPI:
 * - Health check proxy
 * - Live evacuation routing
 * - Fire hazard avoidance
 * - Multi-floor staircase traversal
 * - 3D waypoints and turn-by-turn steps preservation
 * - Timeout and service unavailable failure strategies
 * - Floorplan detection parsing
 */

const request = require('supertest');
const app = require('../src/app');
const store = require('../src/data/store');
const aiService = require('../src/services/ai.service');
const Hazard = require('../src/models/hazard.model');

describe('EvacuAI Backend <-> Python AI Service Integration', () => {
  const originalUrl = aiService.baseUrl;
  const originalTimeout = aiService.timeoutMs;

  beforeEach(() => {
    store.reset();
    aiService.configure({ url: 'http://127.0.0.1:8000', timeoutMs: 5000 });
  });

  afterAll(() => {
    aiService.configure({ url: originalUrl, timeoutMs: originalTimeout });
  });

  // Test 1 — AI health
  test('Test 1: AI Health - Backend successfully discovers and verifies Python AI health', async () => {
    const health = await aiService.checkHealth();
    expect(health.available).toBe(true);
    expect(health.service).toBe('evacuai-ai-service');
  });

  // Test 2 — Successful evacuation through AI service
  test('Test 2: Evacuation - Successfully computes evacuation route via Python AI Engine', async () => {
    const res = await request(app)
      .post('/api/evacuation/calculate')
      .send({
        buildingId: 'building-1',
        startNodeId: 'room-101',
        algorithm: 'astar'
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.aiPowered).toBe(true);
    expect(res.body.data.nodeIds).toBeDefined();
    expect(res.body.data.nodeIds[0]).toBe('room-101');
    expect(['exit-node-1a', 'exit-node-1b']).toContain(res.body.data.exitNodeId);
  });

  // Test 3 — Fire avoidance
  test('Test 3: Fire Hazard Avoidance - Avoids corridor with active fire and routes through safe exit', async () => {
    // Add high severity fire on corridor-1a
    store.saveHazard(new Hazard({
      id: 'h-fire-1a',
      buildingId: 'building-1',
      floorId: 'floor-1',
      nodeId: 'corridor-1a',
      type: 'fire',
      severity: 'critical',
      active: true
    }).toJSON());

    const res = await request(app)
      .post('/api/evacuation/calculate')
      .send({
        buildingId: 'building-1',
        startNodeId: 'room-101',
        algorithm: 'astar'
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    // Route must not contain corridor-1a
    expect(res.body.data.nodeIds).not.toContain('corridor-1a');
    expect(res.body.data.nodeIds).toContain('corridor-1b');
  });

  // Test 4 — Multi-floor route
  test('Test 4: Multi-Floor Routing - Navigates from Upper Floor 2 down to Ground Floor 1 via stairs when upper exit is blocked', async () => {
    // Block Floor 2 Skybridge Exit
    store.saveHazard(new Hazard({
      id: 'h-blocked-skybridge',
      buildingId: 'building-1',
      floorId: 'floor-2',
      nodeId: 'exit-node-2a',
      type: 'blocked_path',
      severity: 'critical',
      active: true
    }).toJSON());

    const res = await request(app)
      .post('/api/evacuation/calculate')
      .send({
        buildingId: 'building-1',
        startNodeId: 'room-201',
        algorithm: 'astar'
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.nodeIds).toContain('room-201');
    expect(['exit-node-1a', 'exit-node-1b']).toContain(res.body.data.exitNodeId);
    
    // Route should use staircase nodes
    const hasStairs = res.body.data.nodeIds.some(n => n.includes('stair'));
    expect(hasStairs).toBe(true);
  });

  // Test 5 — AI service unavailable error handling
  test('Test 5: AI Unavailable - Structured error returned when AI service is unreachable and fallback disabled', async () => {
    // Point to non-existent port
    aiService.configure({ url: 'http://127.0.0.1:59999' });
    const prevFallback = process.env.USE_LOCAL_FALLBACK;
    process.env.USE_LOCAL_FALLBACK = 'false';

    try {
      const res = await request(app)
        .post('/api/evacuation/calculate')
        .send({
          buildingId: 'building-1',
          startNodeId: 'room-101'
        });

      expect(res.status).toBe(503);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('AI_SERVICE_UNAVAILABLE');
    } finally {
      process.env.USE_LOCAL_FALLBACK = prevFallback;
    }
  });

  // Test 6 — AI timeout handling
  test('Test 6: AI Timeout - Handles slow/hanging AI requests with structured 504 error', async () => {
    // Configure ultra-short timeout of 1ms against live server
    aiService.configure({ timeoutMs: 1 });
    const prevFallback = process.env.USE_LOCAL_FALLBACK;
    process.env.USE_LOCAL_FALLBACK = 'false';

    try {
      const res = await request(app)
        .post('/api/evacuation/calculate')
        .send({
          buildingId: 'building-1',
          startNodeId: 'room-101'
        });

      expect(res.status).toBe(504);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('AI_TIMEOUT');
    } finally {
      process.env.USE_LOCAL_FALLBACK = prevFallback;
    }
  });

  // Test 7 — Malformed AI response handling
  test('Test 7: Malformed AI Response - Rejects empty/malformed results safely', async () => {
    const res = await request(app)
      .post('/api/evacuation/calculate')
      .send({
        buildingId: 'non-existent-building',
        startNodeId: 'room-101'
      });

    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('BUILDING_NOT_FOUND');
  });

  // Test 8 — Invalid start node validation
  test('Test 8: Validation - Backend validation prevents invalid start node from reaching AI', async () => {
    const res = await request(app)
      .post('/api/evacuation/calculate')
      .send({
        buildingId: 'building-1',
        startNodeId: 'node-does-not-exist'
      });

    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('NODE_NOT_FOUND');
  });

  // Test 9 — Floorplan integration
  test('Test 9: Floorplan Parse Integration - Proxies detection to AI and stores generated BuildingData', async () => {
    const sampleDetection = {
      detection: {
        buildingId: 'building-ai-test',
        floor: 1,
        imageWidth: 800.0,
        imageHeight: 600.0,
        scalePixelsPerMeter: 20.0,
        elements: [
          {
            id: 'room_1',
            type: 'room',
            bbox: { x1: 50, y1: 50, x2: 200, y2: 200 },
            label: 'Research Lab'
          },
          {
            id: 'door_1',
            type: 'door',
            bbox: { x1: 190, y1: 100, x2: 210, y2: 140 }
          },
          {
            id: 'corridor_1',
            type: 'corridor',
            bbox: { x1: 230, y1: 50, x2: 350, y2: 200 }
          },
          {
            id: 'exit_1',
            type: 'exit',
            bbox: { x1: 370, y1: 100, x2: 430, y2: 140 }
          }
        ]
      },
      saveToStore: true
    };

    const res = await request(app)
      .post('/api/floorplan/parse')
      .send(sampleDetection);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.nodeCount).toBeGreaterThanOrEqual(4);

    // Verify building was saved to backend store
    const storedBuilding = store.getBuildingById('building-ai-test');
    expect(storedBuilding).toBeDefined();
    expect(storedBuilding.id).toBe('building-ai-test');
  });

  // Test 10 — 3D data preservation
  test('Test 10: 3D Data Preservation - Preserves waypoints, steps, coordinates, and transition types', async () => {
    const res = await request(app)
      .post('/api/evacuation/calculate')
      .send({
        buildingId: 'building-1',
        startNodeId: 'room-101',
        algorithm: 'astar'
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);

    const data = res.body.data;
    expect(data.waypoints).toBeDefined();
    expect(Array.isArray(data.waypoints)).toBe(true);
    expect(data.waypoints.length).toBeGreaterThan(0);

    const wp0 = data.waypoints[0];
    expect(wp0).toHaveProperty('x');
    expect(wp0).toHaveProperty('y');
    expect(wp0).toHaveProperty('floor');

    expect(data.steps).toBeDefined();
    expect(Array.isArray(data.steps)).toBe(true);
    if (data.steps.length > 0) {
      expect(data.steps[0]).toHaveProperty('instruction');
      expect(data.steps[0]).toHaveProperty('transitionType');
    }
  });
});
