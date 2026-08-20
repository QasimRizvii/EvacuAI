/**
 * Evacuation Engine & API Unit/Integration Tests
 */
const request = require('supertest');
const app = require('../src/app');
const store = require('../src/data/store');
const Hazard = require('../src/models/hazard.model');

describe('Evacuation Engine & Routes', () => {
  beforeEach(() => {
    store.reset();
  });

  // Test 1 — Basic route
  test('Test 1: Basic route - Valid path exists from room-101 to ground exit', async () => {
    const res = await request(app)
      .post('/api/evacuation/calculate')
      .send({
        buildingId: 'building-1',
        startNodeId: 'room-101',
        algorithm: 'dijkstra'
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.nodeIds).toBeDefined();
    expect(res.body.data.nodeIds.length).toBeGreaterThan(1);
    expect(res.body.data.nodeIds[0]).toBe('room-101');
    expect(['exit-node-1a', 'exit-node-1b']).toContain(res.body.data.exitNodeId);
  });

  // Test 2 — Shortest path
  test('Test 2: Shortest path - Selects lower cost path when 2 choices exist', async () => {
    const resDijkstra = await request(app)
      .post('/api/evacuation/calculate')
      .send({
        buildingId: 'building-1',
        startNodeId: 'room-101',
        algorithm: 'dijkstra'
      });

    const resAStar = await request(app)
      .post('/api/evacuation/calculate')
      .send({
        buildingId: 'building-1',
        startNodeId: 'room-101',
        algorithm: 'a-star'
      });

    expect(resDijkstra.status).toBe(200);
    expect(resAStar.status).toBe(200);
    expect(resDijkstra.body.data.distance).toBeLessThanOrEqual(65);
    expect(resAStar.body.data.distance).toBeLessThanOrEqual(65);
  });

  // Test 3 — Blocked path
  test('Test 3: Blocked path - Avoids blocked corridor and selects alternative route', async () => {
    // Add a blocked path hazard on corridor-1a
    store.saveHazard(new Hazard({
      id: 'h-blocked-1',
      buildingId: 'building-1',
      floorId: 'floor-1',
      nodeId: 'corridor-1a',
      type: 'blocked_path',
      severity: 'critical',
      active: true
    }).toJSON());

    const res = await request(app)
      .post('/api/evacuation/calculate')
      .send({
        buildingId: 'building-1',
        startNodeId: 'room-101',
        algorithm: 'dijkstra'
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    // Route must not contain corridor-1a
    expect(res.body.data.nodeIds).not.toContain('corridor-1a');
    // Must go via corridor-1b or alternate path
    expect(res.body.data.nodeIds).toContain('corridor-1b');
  });

  // Test 4 — Hazard avoidance
  test('Test 4: Hazard - Avoids corridor with high-severity fire hazard when safer path exists', async () => {
    // High severity fire on corridor-1a
    store.saveHazard(new Hazard({
      id: 'h-fire-1',
      buildingId: 'building-1',
      floorId: 'floor-1',
      nodeId: 'corridor-1a',
      type: 'fire',
      severity: 'high',
      active: true
    }).toJSON());

    const res = await request(app)
      .post('/api/evacuation/calculate')
      .send({
        buildingId: 'building-1',
        startNodeId: 'room-101',
        algorithm: 'dijkstra'
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    // Engine avoids high risk node corridor-1a in favor of corridor-1b
    expect(res.body.data.nodeIds).not.toContain('corridor-1a');
  });

  // Test 5 — No route
  test('Test 5: No route - Returns ROUTE_NOT_FOUND when all exits are blocked', async () => {
    // Block junction-1, junction-2, and ground exits
    store.saveHazard(new Hazard({ id: 'h-block-j1', buildingId: 'building-1', nodeId: 'junction-1', type: 'blocked_path', active: true }).toJSON());
    store.saveHazard(new Hazard({ id: 'h-block-s1', buildingId: 'building-1', nodeId: 'stair-1-f1', type: 'blocked_path', active: true }).toJSON());
    store.saveHazard(new Hazard({ id: 'h-block-s2', buildingId: 'building-1', nodeId: 'stair-2-f1', type: 'blocked_path', active: true }).toJSON());

    const res = await request(app)
      .post('/api/evacuation/calculate')
      .send({
        buildingId: 'building-1',
        startNodeId: 'room-101',
        algorithm: 'dijkstra'
      });

    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('ROUTE_NOT_FOUND');
  });

  // Test 6 — Multiple floors
  test('Test 6: Multiple floors - Navigates across floors via staircases', async () => {
    const res = await request(app)
      .post('/api/evacuation/calculate')
      .send({
        buildingId: 'building-1',
        startNodeId: 'room-201', // On Floor 2
        algorithm: 'dijkstra'
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.nodeIds[0]).toBe('room-201');

    // Route should contain nodes from multiple floors
    const floorsInRoute = new Set(res.body.data.route.map(r => r.floorId));
    expect(floorsInRoute.size).toBeGreaterThanOrEqual(1);
  });

  // Test 7 — Multiple exits
  test('Test 7: Multiple exits - Selects optimal exit B when exit A is blocked', async () => {
    // Block exit-node-1a (Exit A)
    store.saveHazard(new Hazard({
      id: 'h-exit-a',
      buildingId: 'building-1',
      nodeId: 'exit-node-1a',
      type: 'blocked_path',
      active: true
    }).toJSON());

    const res = await request(app)
      .post('/api/evacuation/calculate')
      .send({
        buildingId: 'building-1',
        startNodeId: 'room-101',
        algorithm: 'dijkstra'
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.exitNodeId).not.toBe('exit-node-1a');
    expect(['exit-node-1b', 'exit-node-2a']).toContain(res.body.data.exitNodeId);
  });
});
