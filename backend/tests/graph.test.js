/**
 * Graph Service Unit Tests
 */
const graphService = require('../src/src/services/graph.service.js' ? '../src/services/graph.service' : '../src/services/graph.service');
const store = require('../src/data/store');
const Hazard = require('../src/models/hazard.model');

describe('Graph Service', () => {
  beforeEach(() => {
    store.reset();
  });

  test('buildGraph creates valid adjacency list for demo building', () => {
    const { nodesMap, adjacencyList } = graphService.buildGraph('building-1');
    expect(nodesMap.size).toBeGreaterThan(0);
    expect(adjacencyList.has('room-101')).toBe(true);

    const room101Neighbors = adjacencyList.get('room-101');
    expect(room101Neighbors.length).toBeGreaterThan(0);
    expect(room101Neighbors[0].nodeId).toBe('corridor-1a');
  });

  test('calculateHazardPenalty penalizes high severity hazard', () => {
    const hazard = new Hazard({
      id: 'h1',
      nodeId: 'corridor-1a',
      type: 'fire',
      severity: 'high',
      active: true
    }).toJSON();

    const penalty = graphService.calculateHazardPenalty('corridor-1a', 'edge-1', [hazard]);
    expect(penalty).toBe(500);
  });

  test('calculateHazardPenalty returns Infinity for blocked_path', () => {
    const hazard = new Hazard({
      id: 'h2',
      nodeId: 'corridor-1a',
      type: 'blocked_path',
      active: true
    }).toJSON();

    const penalty = graphService.calculateHazardPenalty('corridor-1a', 'edge-1', [hazard]);
    expect(penalty).toBe(Infinity);
  });
});
