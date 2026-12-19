/**
 * Owner Portal, Floor-Plan Upload, Verification Gate & Public Search Tests
 */
const request = require('supertest');
const app = require('../src/app');

describe('EvacuAI Owner Portal & Public Building Platform', () => {
  let token = '';
  let createdBuildingId = '';
  let firstFloorId = '';

  test('Registers an owner account and logs in', async () => {
    const email = `owner_${Date.now()}@evacuai.test`;
    const reg = await request(app)
      .post('/api/owner/auth/register')
      .send({ name: 'Test Owner', email, phone: '555-0101', password: 'password123', role: 'owner' });
    expect(reg.status).toBe(201);
    expect(reg.body.success).toBe(true);
    expect(reg.body.data.token).toBeDefined();

    const login = await request(app)
      .post('/api/owner/auth/login')
      .send({ email, password: 'password123' });
    expect(login.status).toBe(200);
    token = login.body.data.token;
  });

  test('Creates a draft building hidden from public search', async () => {
    const uniqueName = `Quantum Science Hall ${Date.now()}`;
    const res = await request(app)
      .post('/api/owner/buildings')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: uniqueName,
        address: '42 Innovation Way',
        city: 'Metropolis',
        category: 'College',
        floorCount: 3,
      });

    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe('draft');
    createdBuildingId = res.body.data.id;
    firstFloorId = res.body.data.floors[1].id; // Ground floor

    const pub = await request(app).get(`/api/public/buildings/search?q=${encodeURIComponent(uniqueName)}`);
    expect(pub.status).toBe(200);
    expect(pub.body.data.length).toBe(0); // Unverified building must NOT appear publicly
  });

  test('Rejects unsupported floor-plan file formats', async () => {
    const res = await request(app)
      .post(`/api/owner/buildings/${createdBuildingId}/floors/${firstFloorId}/upload`)
      .set('Authorization', `Bearer ${token}`)
      .send({ fileName: 'malware.exe', sizeBytes: 1200 });
    expect(res.status).toBe(400);
  });

  test('Accepts valid PNG floor plan and moves building to awaiting_verification', async () => {
    const res = await request(app)
      .post(`/api/owner/buildings/${createdBuildingId}/floors/${firstFloorId}/upload`)
      .set('Authorization', `Bearer ${token}`)
      .send({ fileName: 'ground-floor.png', mimeType: 'image/png', sizeBytes: 24000, pixelsPerMeter: 20 });
    expect(res.status).toBe(200);
    expect(res.body.data.floor.processingStatus).toBe('awaiting_verification');
    expect(res.body.data.floor.elements.length).toBeGreaterThan(5);
  });

  test('Blocks publishing until critical safety checklist is verified', async () => {
    const blocked = await request(app)
      .patch(`/api/owner/buildings/${createdBuildingId}/verify`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'approved', checklist: { scaleConfirmed: false } });
    expect(blocked.status).toBe(400);

    const approved = await request(app)
      .patch(`/api/owner/buildings/${createdBuildingId}/verify`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        status: 'approved',
        checklist: {
          scaleConfirmed: true,
          exitsVerified: true,
          staircasesVerified: true,
          corridorsConnected: true,
          ownershipReviewed: true,
        },
      });
    expect(approved.status).toBe(200);
    expect(approved.body.data.status).toBe('approved');
  });

  test('Exposes approved building in public search without leaking private owner email', async () => {
    const res = await request(app).get('/api/public/buildings/search?city=Metropolis');
    expect(res.status).toBe(200);
    const match = res.body.data.find((b) => b.id === createdBuildingId);
    expect(match).toBeDefined();
    expect(match.ownerEmail).toBeUndefined();
    expect(match.verificationStatus).toBe('approved');
  });

  test('Audit logs capture creation, upload, and approval', async () => {
    const res = await request(app).get('/api/owner/audit-logs');
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeGreaterThanOrEqual(4);
  });

  test('SSE status endpoint responds cleanly', async () => {
    const res = await request(app).get('/api/realtime/status');
    expect(res.status).toBe(200);
    expect(res.body.data.protocol).toBe('SSE');
  });
});
