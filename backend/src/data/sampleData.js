/**
 * Initial Sample Data for EvacuAI Backend
 */
const Building = require('../models/building.model');
const Floor = require('../models/floor.model');
const Node = require('../models/node.model');
const Edge = require('../models/edge.model');
const Exit = require('../models/exit.model');
const Hazard = require('../models/hazard.model');

function getSampleData() {
  const building = new Building({
    id: 'building-1',
    name: 'Demo Building',
    floors: ['floor-1', 'floor-2']
  });

  const floor1Nodes = [
    new Node({ id: 'room-101', floorId: 'floor-1', type: 'room', name: 'Room 101', x: 10, y: 10, z: 0 }),
    new Node({ id: 'room-102', floorId: 'floor-1', type: 'room', name: 'Room 102', x: 10, y: 30, z: 0 }),
    new Node({ id: 'corridor-1a', floorId: 'floor-1', type: 'corridor', name: 'Ground Corridor A', x: 30, y: 10, z: 0 }),
    new Node({ id: 'corridor-1b', floorId: 'floor-1', type: 'corridor', name: 'Ground Corridor B', x: 30, y: 30, z: 0 }),
    new Node({ id: 'junction-1', floorId: 'floor-1', type: 'junction', name: 'Ground Central Junction', x: 50, y: 20, z: 0 }),
    new Node({ id: 'stair-1-f1', floorId: 'floor-1', type: 'staircase', name: 'Staircase 1 (Ground)', x: 50, y: 0, z: 0 }),
    new Node({ id: 'stair-2-f1', floorId: 'floor-1', type: 'staircase', name: 'Staircase 2 (Ground)', x: 50, y: 40, z: 0 }),
    new Node({ id: 'exit-node-1a', floorId: 'floor-1', type: 'exit', name: 'Main Ground Exit A', x: 70, y: 10, z: 0 }),
    new Node({ id: 'exit-node-1b', floorId: 'floor-1', type: 'exit', name: 'Emergency Ground Exit B', x: 70, y: 30, z: 0 })
  ];

  const floor1Edges = [
    new Edge({ id: 'edge-101a', from: 'room-101', to: 'corridor-1a', distance: 10, travelTime: 8 }),
    new Edge({ id: 'edge-101b', from: 'room-101', to: 'corridor-1b', distance: 25, travelTime: 20 }), // Alternative path from room-101
    new Edge({ id: 'edge-102b', from: 'room-102', to: 'corridor-1b', distance: 10, travelTime: 8 }),
    new Edge({ id: 'edge-c1a-j1', from: 'corridor-1a', to: 'junction-1', distance: 15, travelTime: 10 }),
    new Edge({ id: 'edge-c1b-j1', from: 'corridor-1b', to: 'junction-1', distance: 15, travelTime: 10 }),
    new Edge({ id: 'edge-c1a-c1b', from: 'corridor-1a', to: 'corridor-1b', distance: 20, travelTime: 15 }),
    new Edge({ id: 'edge-j1-ex1a', from: 'junction-1', to: 'exit-node-1a', distance: 20, travelTime: 15 }),
    new Edge({ id: 'edge-j1-ex1b', from: 'junction-1', to: 'exit-node-1b', distance: 20, travelTime: 15 }),
    new Edge({ id: 'edge-c1a-s1f1', from: 'corridor-1a', to: 'stair-1-f1', distance: 15, travelTime: 12 }),
    new Edge({ id: 'edge-c1b-s2f1', from: 'corridor-1b', to: 'stair-2-f1', distance: 15, travelTime: 12 })
  ];

  const floor1Exits = [
    new Exit({ id: 'exit-1', nodeId: 'exit-node-1a', type: 'main_exit', floorId: 'floor-1' }),
    new Exit({ id: 'exit-2', nodeId: 'exit-node-1b', type: 'emergency_exit', floorId: 'floor-1' })
  ];

  const floor1 = new Floor({
    id: 'floor-1',
    buildingId: 'building-1',
    name: 'Ground Floor',
    level: 1,
    nodes: floor1Nodes.map(n => n.toJSON()),
    edges: floor1Edges.map(e => e.toJSON())
  });

  const floor2Nodes = [
    new Node({ id: 'room-201', floorId: 'floor-2', type: 'room', name: 'Room 201', x: 10, y: 10, z: 10 }),
    new Node({ id: 'room-202', floorId: 'floor-2', type: 'room', name: 'Room 202', x: 10, y: 30, z: 10 }),
    new Node({ id: 'corridor-2a', floorId: 'floor-2', type: 'corridor', name: 'Upper Corridor A', x: 30, y: 10, z: 10 }),
    new Node({ id: 'corridor-2b', floorId: 'floor-2', type: 'corridor', name: 'Upper Corridor B', x: 30, y: 30, z: 10 }),
    new Node({ id: 'junction-2', floorId: 'floor-2', type: 'junction', name: 'Upper Central Junction', x: 50, y: 20, z: 10 }),
    new Node({ id: 'stair-1-f2', floorId: 'floor-2', type: 'staircase', name: 'Staircase 1 (Upper)', x: 50, y: 0, z: 10 }),
    new Node({ id: 'stair-2-f2', floorId: 'floor-2', type: 'staircase', name: 'Staircase 2 (Upper)', x: 50, y: 40, z: 10 }),
    new Node({ id: 'exit-node-2a', floorId: 'floor-2', type: 'exit', name: 'Upper Skybridge Exit', x: 70, y: 20, z: 10 })
  ];

  const floor2Edges = [
    new Edge({ id: 'edge-201a', from: 'room-201', to: 'corridor-2a', distance: 10, travelTime: 8 }),
    new Edge({ id: 'edge-201b', from: 'room-201', to: 'corridor-2b', distance: 25, travelTime: 20 }), // Alternative path from room-201
    new Edge({ id: 'edge-202b', from: 'room-202', to: 'corridor-2b', distance: 10, travelTime: 8 }),
    new Edge({ id: 'edge-c2a-j2', from: 'corridor-2a', to: 'junction-2', distance: 15, travelTime: 10 }),
    new Edge({ id: 'edge-c2b-j2', from: 'corridor-2b', to: 'junction-2', distance: 15, travelTime: 10 }),
    new Edge({ id: 'edge-c2a-c2b', from: 'corridor-2a', to: 'corridor-2b', distance: 20, travelTime: 15 }),
    new Edge({ id: 'edge-j2-ex2a', from: 'junction-2', to: 'exit-node-2a', distance: 25, travelTime: 20 }),
    new Edge({ id: 'edge-c2a-s1f2', from: 'corridor-2a', to: 'stair-1-f2', distance: 15, travelTime: 12 }),
    new Edge({ id: 'edge-c2b-s2f2', from: 'corridor-2b', to: 'stair-2-f2', distance: 15, travelTime: 12 })
  ];

  const floor2Exits = [
    new Exit({ id: 'exit-3', nodeId: 'exit-node-2a', type: 'emergency_exit', floorId: 'floor-2' })
  ];

  const floor2 = new Floor({
    id: 'floor-2',
    buildingId: 'building-1',
    name: 'Upper Floor',
    level: 2,
    nodes: floor2Nodes.map(n => n.toJSON()),
    edges: floor2Edges.map(e => e.toJSON())
  });

  // Inter-floor staircase connections
  const interFloorEdges = [
    new Edge({ id: 'edge-stair-1', from: 'stair-1-f1', to: 'stair-1-f2', distance: 20, travelTime: 25 }),
    new Edge({ id: 'edge-stair-2', from: 'stair-2-f1', to: 'stair-2-f2', distance: 20, travelTime: 25 })
  ];

  const sampleHazards = [
    new Hazard({
      id: 'hazard-demo-1',
      buildingId: 'building-1',
      floorId: 'floor-1',
      nodeId: 'corridor-1b',
      type: 'smoke',
      severity: 'medium',
      active: false
    })
  ];

  return {
    buildings: [building.toJSON()],
    floors: [floor1.toJSON(), floor2.toJSON()],
    nodes: [...floor1Nodes.map(n => n.toJSON()), ...floor2Nodes.map(n => n.toJSON())],
    edges: [...floor1Edges.map(e => e.toJSON()), ...floor2Edges.map(e => e.toJSON()), ...interFloorEdges.map(e => e.toJSON())],
    exits: [...floor1Exits.map(x => x.toJSON()), ...floor2Exits.map(x => x.toJSON())],
    hazards: sampleHazards.map(h => h.toJSON())
  };
}

module.exports = getSampleData;
