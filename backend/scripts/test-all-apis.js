/**
 * EvacuAI API Test Runner Script
 * Automatically starts the server and tests all REST API endpoints sequentially.
 */
const http = require('http');
const app = require('../src/app');
const store = require('../src/data/store');

const PORT = 5001; // Separate port for script testing

function makeRequest(options, postData = null) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => {
        try {
          const parsed = JSON.parse(body);
          resolve({ status: res.statusCode, body: parsed });
        } catch (e) {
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

async function runApiTests() {
  store.reset();
  const server = app.listen(PORT);

  console.log(`\n==================================================`);
  console.log(`🚀 Starting EvacuAI API Verification Test Runner`);
  console.log(`==================================================\n`);

  let passed = 0;
  let failed = 0;

  async function assertApi(name, options, postData, expectedStatus, checkFn) {
    try {
      options.host = 'localhost';
      options.port = PORT;
      if (postData && !options.headers) {
        options.headers = { 'Content-Type': 'application/json' };
      }
      const res = await makeRequest(options, postData);
      const isStatusOk = res.status === expectedStatus;
      const isCustomOk = checkFn ? checkFn(res.body) : true;

      if (isStatusOk && isCustomOk) {
        console.log(` ✅ PASS: [${options.method || 'GET'}] ${options.path} - ${name}`);
        passed++;
      } else {
        console.log(` ❌ FAIL: [${options.method || 'GET'}] ${options.path} - ${name}`);
        console.log(`    Expected Status: ${expectedStatus}, Received: ${res.status}`);
        console.log(`    Response Body:`, JSON.stringify(res.body, null, 2));
        failed++;
      }
    } catch (err) {
      console.log(` ❌ ERROR: [${options.method || 'GET'}] ${options.path} - ${name}`);
      console.log(`    Error: ${err.message}`);
      failed++;
    }
  }

  // 1. Health API
  await assertApi('Health Check', { path: '/api/health', method: 'GET' }, null, 200, b => b.success && b.message.includes('running'));

  // 2. Buildings API
  await assertApi('Get All Buildings', { path: '/api/buildings', method: 'GET' }, null, 200, b => b.success && Array.isArray(b.data));
  await assertApi('Get Building by ID', { path: '/api/buildings/building-1', method: 'GET' }, null, 200, b => b.success && b.data.id === 'building-1');
  await assertApi('Create Building', { path: '/api/buildings', method: 'POST' }, { name: 'Test Innovation Tower' }, 201, b => b.success && b.data.name === 'Test Innovation Tower');

  // 3. Floors API
  await assertApi('Get Building Floors', { path: '/api/buildings/building-1/floors', method: 'GET' }, null, 200, b => b.success && Array.isArray(b.data) && b.data.length >= 2);
  await assertApi('Get Floor by ID', { path: '/api/floors/floor-1', method: 'GET' }, null, 200, b => b.success && b.data.id === 'floor-1');

  // 4. Hazards API
  await assertApi('Get All Hazards', { path: '/api/hazards', method: 'GET' }, null, 200, b => b.success);
  let createdHazardId = null;
  await assertApi('Create Hazard', { path: '/api/hazards', method: 'POST' }, { buildingId: 'building-1', nodeId: 'corridor-1a', type: 'fire', severity: 'high', active: true }, 201, b => {
    createdHazardId = b.data.id;
    return b.success && b.data.type === 'fire';
  });
  if (createdHazardId) {
    await assertApi('Get Hazard by ID', { path: `/api/hazards/${createdHazardId}`, method: 'GET' }, null, 200, b => b.success && b.data.id === createdHazardId);
    await assertApi('Update Hazard', { path: `/api/hazards/${createdHazardId}`, method: 'PATCH' }, { severity: 'critical' }, 200, b => b.success && b.data.severity === 'critical');
    await assertApi('Delete Hazard', { path: `/api/hazards/${createdHazardId}`, method: 'DELETE' }, null, 200, b => b.success);
  }

  // 5. Evacuation Routing API
  await assertApi('Calculate Route (Dijkstra)', { path: '/api/evacuation/calculate', method: 'POST' }, { buildingId: 'building-1', startNodeId: 'room-101', algorithm: 'dijkstra' }, 200, b => b.success && b.data.nodeIds && b.data.algorithm === 'dijkstra');
  await assertApi('Calculate Route (A*)', { path: '/api/evacuation/calculate', method: 'POST' }, { buildingId: 'building-1', startNodeId: 'room-201', algorithm: 'a-star' }, 200, b => b.success && b.data.nodeIds && b.data.algorithm === 'a-star');
  await assertApi('Calculate Route under Active Hazard', { path: '/api/evacuation/calculate', method: 'POST' }, { buildingId: 'building-1', startNodeId: 'room-101', algorithm: 'dijkstra', hazards: [{ nodeId: 'corridor-1a', type: 'blocked_path', severity: 'critical' }] }, 200, b => b.success && !b.data.nodeIds.includes('corridor-1a'));
  await assertApi('Calculate Route (No Exit Available Error)', { path: '/api/evacuation/calculate', method: 'POST' }, { buildingId: 'building-1', startNodeId: 'room-101', algorithm: 'dijkstra', hazards: [{ nodeId: 'corridor-1a', type: 'blocked_path' }, { nodeId: 'corridor-1b', type: 'blocked_path' }] }, 404, b => !b.success && b.error.code === 'ROUTE_NOT_FOUND');

  console.log(`\n==================================================`);
  console.log(`📊 Test Summary: ${passed} Passed, ${failed} Failed`);
  console.log(`==================================================\n`);

  process.exitCode = failed > 0 ? 1 : 0;
  server.close();
}

runApiTests();
