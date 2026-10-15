/**
 * EvacuAI AI-Backend Integration Test Script
 * 
 * Verifies live server-to-server communication between Express Backend and Python AI Service.
 */

const http = require('http');
const app = require('../src/app');
const store = require('../src/data/store');
const Hazard = require('../src/models/hazard.model');
const aiService = require('../src/services/ai.service');

const PORT = 5002;

function makeRequest(options, postData = null) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => {
        try {
          const parsed = JSON.parse(body);
          resolve({ status: res.statusCode, body: parsed });
        } catch {
          resolve({ status: res.statusCode, body });
        }
      });
    });

    req.on('error', reject);

    if (postData) {
      req.write(typeof postData === 'string' ? postData : JSON.stringify(postData));
    }
    req.end();
  });
}

async function runIntegrationVerification() {
  console.log('Starting EvacuAI AI-Backend Integration Verification...');
  store.reset();

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(PORT, resolve));
  console.log(`Backend temporary verification server listening on port ${PORT}`);

  const results = {
    backend: 'FAIL',
    aiService: 'FAIL',
    aiHealth: 'FAIL',
    evacuation: 'FAIL',
    fireAvoidance: 'FAIL',
    multiFloor: 'FAIL',
    waypoints3D: 'FAIL',
    floorplan: 'FAIL'
  };

  try {
    // 1. Backend Self-Check
    const resHealth = await makeRequest({
      hostname: 'localhost',
      port: PORT,
      path: '/api/health',
      method: 'GET'
    });
    if (resHealth.status === 200 && resHealth.body?.success) {
      results.backend = 'PASS';
    }

    // 2. AI Service Health Check
    const aiHealth = await aiService.checkHealth();
    if (aiHealth.available) {
      results.aiService = 'PASS';
      results.aiHealth = 'PASS';
    }

    // 3. Live Evacuation Route through Backend -> AI
    const resEvac = await makeRequest({
      hostname: 'localhost',
      port: PORT,
      path: '/api/evacuation/calculate',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    }, {
      buildingId: 'building-1',
      startNodeId: 'room-101',
      algorithm: 'astar'
    });

    if (resEvac.status === 200 && resEvac.body?.success && resEvac.body.data?.nodeIds?.length > 1) {
      results.evacuation = 'PASS';
      if (resEvac.body.data.waypoints && resEvac.body.data.waypoints.length > 0) {
        results.waypoints3D = 'PASS';
      }
    }

    // 4. Fire Avoidance Test
    store.saveHazard(new Hazard({
      id: 'hazard-fire-verify',
      buildingId: 'building-1',
      floorId: 'floor-1',
      nodeId: 'corridor-1a',
      type: 'fire',
      severity: 'critical',
      active: true
    }).toJSON());

    const resFire = await makeRequest({
      hostname: 'localhost',
      port: PORT,
      path: '/api/evacuation/calculate',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    }, {
      buildingId: 'building-1',
      startNodeId: 'room-101',
      algorithm: 'astar'
    });

    if (resFire.status === 200 && resFire.body?.data?.nodeIds && !resFire.body.data.nodeIds.includes('corridor-1a')) {
      results.fireAvoidance = 'PASS';
    }

    // 5. Multi-Floor Navigation Test (Block Floor 2 skybridge exit)
    store.saveHazard(new Hazard({
      id: 'hazard-block-skybridge',
      buildingId: 'building-1',
      floorId: 'floor-2',
      nodeId: 'exit-node-2a',
      type: 'blocked_path',
      severity: 'critical',
      active: true
    }).toJSON());

    const resMultiFloor = await makeRequest({
      hostname: 'localhost',
      port: PORT,
      path: '/api/evacuation/calculate',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    }, {
      buildingId: 'building-1',
      startNodeId: 'room-201',
      algorithm: 'astar'
    });

    if (resMultiFloor.status === 200 && resMultiFloor.body?.data?.nodeIds?.some(n => n.includes('stair'))) {
      results.multiFloor = 'PASS';
    }

    // 6. Floorplan Parse Integration Test
    const resFloorplan = await makeRequest({
      hostname: 'localhost',
      port: PORT,
      path: '/api/floorplan/parse',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    }, {
      detection: {
        buildingId: 'bldg-verify-floorplan',
        floor: 1,
        imageWidth: 800,
        imageHeight: 600,
        elements: [
          { id: 'r1', type: 'room', bbox: { x1: 50, y1: 50, x2: 200, y2: 200 }, label: 'Office' },
          { id: 'd1', type: 'door', bbox: { x1: 190, y1: 110, x2: 210, y2: 150 } },
          { id: 'c1', type: 'corridor', bbox: { x1: 230, y1: 50, x2: 350, y2: 200 } },
          { id: 'ex1', type: 'exit', bbox: { x1: 370, y1: 110, x2: 430, y2: 150 } }
        ]
      }
    });

    if (resFloorplan.status === 200 && resFloorplan.body?.success) {
      results.floorplan = 'PASS';
    }

  } catch (err) {
    console.error('Integration test encountered an unexpected error:', err);
  }

  const allPass = Object.values(results).every(v => v === 'PASS');

  console.log('\n====================================');
  console.log('EVACUAI AI-BACKEND INTEGRATION');
  console.log('====================================\n');
  console.log(`Backend:       ${results.backend}`);
  console.log(`AI Service:    ${results.aiService}`);
  console.log(`AI Health:     ${results.aiHealth}`);
  console.log(`Evacuation:    ${results.evacuation}`);
  console.log(`Fire Avoidance:${results.fireAvoidance}`);
  console.log(`Multi-Floor:   ${results.multiFloor}`);
  console.log(`3D Waypoints:  ${results.waypoints3D}`);
  console.log(`Floorplan:     ${results.floorplan}`);
  console.log(`\nOVERALL: ${allPass ? 'READY' : 'NOT READY'}`);
  console.log('====================================\n');

  process.exitCode = allPass ? 0 : 1;
  server.close();
}

runIntegrationVerification();
