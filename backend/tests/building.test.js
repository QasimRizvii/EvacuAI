/**
 * Building & Hazard REST API Integration Tests
 */
const request = require('supertest');
const app = require('../src/app');
const store = require('../src/data/store');

describe('Building & Hazard REST APIs', () => {
  beforeEach(() => {
    store.reset();
  });

  test('GET /api/health - Returns 200 health check status', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.message).toContain('EvacuAI backend is running');
  });

  test('GET /api/buildings - Lists all buildings', async () => {
    const res = await request(app).get('/api/buildings');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.length).toBeGreaterThan(0);
  });

  test('GET /api/buildings/:id - Returns specific building', async () => {
    const res = await request(app).get('/api/buildings/building-1');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.id).toBe('building-1');
  });

  test('POST /api/buildings - Creates a new building', async () => {
    const res = await request(app)
      .post('/api/buildings')
      .send({ name: 'Innovation Center' });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.name).toBe('Innovation Center');
    expect(res.body.data.id).toBeDefined();
  });

  test('GET /api/hazards & POST /api/hazards - Hazard lifecycle', async () => {
    const createRes = await request(app)
      .post('/api/hazards')
      .send({
        buildingId: 'building-1',
        nodeId: 'corridor-1a',
        type: 'fire',
        severity: 'high',
        active: true
      });

    expect(createRes.status).toBe(201);
    expect(createRes.body.success).toBe(true);
    const hazardId = createRes.body.data.id;

    const getRes = await request(app).get(`/api/hazards/${hazardId}`);
    expect(getRes.status).toBe(200);
    expect(getRes.body.data.type).toBe('fire');

    const updateRes = await request(app)
      .patch(`/api/hazards/${hazardId}`)
      .send({ severity: 'critical' });

    expect(updateRes.status).toBe(200);
    expect(updateRes.body.data.severity).toBe('critical');

    const deleteRes = await request(app).delete(`/api/hazards/${hazardId}`);
    expect(deleteRes.status).toBe(200);
  });
});
