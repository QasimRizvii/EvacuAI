import type {
  BuildingDefinition,
  BuildingEdge,
  BuildingFloor,
  BuildingNode,
  FloorCode,
  HazardEvent,
} from '../types/evacuation';

export const FLOOR_HEIGHT = 3.6;
export const BUILDING_WIDTH = 28; // X: -14..+14
export const BUILDING_DEPTH = 18; // Z: -9..+9

const FLOOR_SPECS: Array<{
  id: string;
  code: FloorCode;
  name: string;
  level: number;
}> = [
  { id: 'floor-b1', code: 'B1', name: 'Basement', level: -1 },
  { id: 'floor-g', code: 'G', name: 'Ground Floor', level: 0 },
  { id: 'floor-1', code: '1F', name: 'First Floor', level: 1 },
  { id: 'floor-2', code: '2F', name: 'Second Floor', level: 2 },
  { id: 'floor-3', code: '3F', name: 'Third Floor', level: 3 },
  { id: 'floor-r', code: 'R', name: 'Rooftop', level: 4 },
];

const floors: BuildingFloor[] = FLOOR_SPECS.map((f) => ({
  id: f.id,
  code: f.code,
  name: f.name,
  level: f.level,
  elevation: f.level * FLOOR_HEIGHT,
  height: FLOOR_HEIGHT,
  width: BUILDING_WIDTH,
  depth: BUILDING_DEPTH,
}));

const elevationByCode = Object.fromEntries(floors.map((f) => [f.code, f.elevation])) as Record<
  FloorCode,
  number
>;
const floorIdByCode = Object.fromEntries(floors.map((f) => [f.code, f.id])) as Record<
  FloorCode,
  string
>;

function makeNode(
  id: string,
  floorCode: FloorCode,
  name: string,
  type: BuildingNode['type'],
  x: number,
  z: number,
  width: number,
  depth: number,
  extra: Partial<BuildingNode> = {}
): BuildingNode {
  return {
    id,
    floorId: floorIdByCode[floorCode],
    floorCode,
    name,
    type,
    x,
    y: elevationByCode[floorCode],
    z,
    width,
    depth,
    capacity: extra.capacity ?? (type === 'classroom' ? 40 : type === 'lab' ? 28 : type === 'office' ? 8 : 20),
    occupancy: extra.occupancy ?? 0,
    accessible: extra.accessible ?? true,
    isExit: extra.isExit ?? false,
    temperatureC: extra.temperatureC ?? 22,
    smokePpm: extra.smokePpm ?? 8,
    sensorStatus: extra.sensorStatus ?? 'online',
    ...extra,
  };
}

function makeEdge(
  id: string,
  from: string,
  to: string,
  distance: number,
  kind: BuildingEdge['kind'],
  extra: Partial<BuildingEdge> = {}
): BuildingEdge {
  const speed = kind === 'staircase' || kind === 'exterior_stair' ? 0.95 : 1.35;
  return {
    id,
    from,
    to,
    distance,
    travelTime: extra.travelTime ?? Math.round((distance / speed) * 10) / 10,
    bidirectional: extra.bidirectional ?? true,
    kind,
    widthMeters: extra.widthMeters ?? (kind === 'corridor' ? 2.6 : kind === 'staircase' ? 1.8 : 1.4),
    congestion: extra.congestion ?? 0.12,
    blocked: extra.blocked ?? false,
    accessible: extra.accessible ?? (kind !== 'staircase' && kind !== 'exterior_stair'),
  };
}

// ============================================================
// NODES ACROSS ALL 6 LEVELS (B1, G, 1F, 2F, 3F, R)
// ============================================================

const nodes: BuildingNode[] = [
  // ---------- BASEMENT (B1) ----------
  makeNode('b1-server', 'B1', 'Server & Data Vault', 'lab', -9, -4.8, 7.5, 6.2, { occupancy: 2, temperatureC: 20 }),
  makeNode('b1-storage', 'B1', 'Archives & Storage', 'utility', 0, -4.8, 8.2, 6.2, { occupancy: 1 }),
  makeNode('b1-mep', 'B1', 'Mechanical & MEP Plant', 'utility', -9, 4.8, 7.5, 6.2, { occupancy: 2, temperatureC: 26 }),
  makeNode('b1-parking', 'B1', 'Sub-Level Bay', 'lobby', 3.5, 4.8, 12, 6.2, { occupancy: 6 }),
  makeNode('b1-corr-w', 'B1', 'B1 West Corridor', 'corridor', -8.2, 0, 8, 2.8, { occupancy: 1 }),
  makeNode('b1-corr-c', 'B1', 'B1 Central Corridor', 'corridor', 0, 0, 8.4, 2.8, { occupancy: 1 }),
  makeNode('b1-corr-e', 'B1', 'B1 East Corridor', 'corridor', 8.2, 0, 8, 2.8, { occupancy: 1 }),
  makeNode('b1-stair-n', 'B1', 'North Stairwell (B1)', 'staircase', -11.5, -6.2, 3.2, 3.2, { accessible: false }),
  makeNode('b1-stair-s', 'B1', 'South Stairwell (B1)', 'staircase', 11.5, 6.2, 3.2, 3.2, { accessible: false }),
  makeNode('b1-elev', 'B1', 'Central Elevator (B1)', 'elevator', 11.5, -5.8, 2.6, 2.6, { accessible: true }),
  makeNode('b1-exit-ramp', 'B1', 'Basement Service Exit', 'exit', 13.8, 0, 2.2, 3.2, {
    isExit: true,
    exitType: 'emergency_exit',
    shortLabel: 'B1 Exit',
  }),

  // ---------- GROUND FLOOR (G) ----------
  makeNode('g-lobby', 'G', 'Main Reception Lobby', 'lobby', 0, 4.8, 9, 6.2, { occupancy: 18 }),
  makeNode('g-lecture', 'G', 'Lecture Hall G01', 'classroom', -8.8, -4.8, 8.2, 6.2, { occupancy: 34, capacity: 60 }),
  makeNode('g-seminar', 'G', 'Seminar Room G02', 'classroom', 0, -4.8, 7.6, 6.2, { occupancy: 16 }),
  makeNode('g-admin', 'G', 'Admin & Security Office', 'office', -8.8, 4.8, 8.2, 6.2, { occupancy: 5 }),
  makeNode('g-cafe', 'G', 'Student Lounge & Café', 'lobby', 7.8, 4.8, 6.4, 6.2, { occupancy: 14 }),
  makeNode('g-corr-w', 'G', 'Ground West Corridor', 'corridor', -8.2, 0, 8, 2.8, { occupancy: 4 }),
  makeNode('g-corr-c', 'G', 'Ground Central Atrium', 'corridor', 0, 0, 8.4, 2.8, { occupancy: 8 }),
  makeNode('g-corr-e', 'G', 'Ground East Corridor', 'corridor', 8.2, 0, 8, 2.8, { occupancy: 6 }),
  makeNode('g-stair-n', 'G', 'North Stairwell (G)', 'staircase', -11.5, -6.2, 3.2, 3.2, { accessible: false }),
  makeNode('g-stair-s', 'G', 'South Stairwell (G)', 'staircase', 11.5, 6.2, 3.2, 3.2, { accessible: false }),
  makeNode('g-stair-ext', 'G', 'East Fire Escape (G)', 'staircase', 10.6, -6.2, 3, 3, { accessible: false }),
  makeNode('g-elev', 'G', 'Central Elevator (G)', 'elevator', 11.5, -5.8, 2.6, 2.6, { accessible: true }),
  makeNode('g-exit-main', 'G', 'Main Exit (Ground East)', 'exit', 13.8, 0, 2.2, 3.6, {
    isExit: true,
    exitType: 'main_exit',
    shortLabel: 'Main Exit',
  }),
  makeNode('g-exit-west', 'G', 'Accessible Ramp Exit (West)', 'exit', -13.8, 0, 2.2, 3.6, {
    isExit: true,
    exitType: 'accessible_exit',
    shortLabel: 'Ramp Exit',
    accessible: true,
  }),
  makeNode('g-exit-south', 'G', 'South Courtyard Exit', 'exit', 0, 8.8, 3.8, 2.1, {
    isExit: true,
    exitType: 'emergency_exit',
    shortLabel: 'South Exit',
  }),

  // ---------- FIRST FLOOR (1F) ----------
  makeNode('1f-class-101', '1F', 'Classroom 101', 'classroom', -8.8, -4.8, 8.2, 6.2, { occupancy: 28 }),
  makeNode('1f-physics', '1F', 'Physics Lab 103', 'lab', 0, -4.8, 7.6, 6.2, { occupancy: 20 }),
  makeNode('1f-class-102', '1F', 'Classroom 102', 'classroom', -8.8, 4.8, 8.2, 6.2, { occupancy: 24 }),
  makeNode('1f-office-104', '1F', 'Faculty Office 104', 'office', 0, 4.8, 7.6, 6.2, { occupancy: 6 }),
  makeNode('1f-lounge', '1F', 'Study Commons 105', 'lobby', 7.8, 4.8, 6.4, 6.2, { occupancy: 12 }),
  makeNode('1f-corr-w', '1F', '1F West Corridor', 'corridor', -8.2, 0, 8, 2.8, { occupancy: 3 }),
  makeNode('1f-corr-c', '1F', '1F Central Corridor', 'corridor', 0, 0, 8.4, 2.8, { occupancy: 5 }),
  makeNode('1f-corr-e', '1F', '1F East Corridor', 'corridor', 8.2, 0, 8, 2.8, { occupancy: 4 }),
  makeNode('1f-stair-n', '1F', 'North Stairwell (1F)', 'staircase', -11.5, -6.2, 3.2, 3.2, { accessible: false }),
  makeNode('1f-stair-s', '1F', 'South Stairwell (1F)', 'staircase', 11.5, 6.2, 3.2, 3.2, { accessible: false }),
  makeNode('1f-stair-ext', '1F', 'East Fire Escape (1F)', 'staircase', 10.6, -6.2, 3, 3, { accessible: false }),
  makeNode('1f-elev', '1F', 'Central Elevator (1F)', 'elevator', 11.5, -5.8, 2.6, 2.6, { accessible: true }),

  // ---------- SECOND FLOOR (2F) ----------
  makeNode('2f-conf-2a', '2F', 'Conference Room 2A', 'conference', -8.8, 4.8, 8.2, 6.2, {
    occupancy: 14,
    shortLabel: 'Room 2A',
  }),
  makeNode('2f-class-202', '2F', 'Classroom 202', 'classroom', -8.8, -4.8, 8.2, 6.2, { occupancy: 26 }),
  makeNode('2f-chem-lab', '2F', 'Chemistry Lab 201', 'lab', 0, -4.8, 7.6, 6.2, {
    occupancy: 18,
    shortLabel: 'Chem Lab',
  }),
  makeNode('2f-robotics', '2F', 'Robotics Lab 203', 'lab', 7.8, -4.8, 6.4, 6.2, { occupancy: 15 }),
  makeNode('2f-dean', '2F', 'Dean Office 204', 'office', 0, 4.8, 7.6, 6.2, { occupancy: 4 }),
  makeNode('2f-seminar', '2F', 'Design Seminar 205', 'classroom', 7.8, 4.8, 6.4, 6.2, { occupancy: 16 }),
  makeNode('2f-corr-w', '2F', '2F West Corridor', 'corridor', -8.2, 0, 8, 2.8, { occupancy: 5 }),
  makeNode('2f-corr-c', '2F', '2F Central Corridor', 'corridor', 0, 0, 8.4, 2.8, { occupancy: 7 }),
  makeNode('2f-corr-e', '2F', '2F East Corridor', 'corridor', 8.2, 0, 8, 2.8, { occupancy: 6 }),
  makeNode('2f-stair-n', '2F', 'North Stairwell (2F)', 'staircase', -11.5, -6.2, 3.2, 3.2, { accessible: false }),
  makeNode('2f-stair-s', '2F', 'South Stairwell (2F)', 'staircase', 11.5, 6.2, 3.2, 3.2, { accessible: false }),
  makeNode('2f-stair-ext', '2F', 'East Fire Escape (2F)', 'staircase', 10.6, -6.2, 3, 3, { accessible: false }),
  makeNode('2f-elev', '2F', 'Central Elevator (2F)', 'elevator', 11.5, -5.8, 2.6, 2.6, { accessible: true }),
  makeNode('2f-refuge', '2F', '2F Accessible Refuge Bay', 'refuge', -12.6, 4.8, 2.6, 3.4, {
    isExit: false,
    accessible: true,
    shortLabel: 'Refuge Bay',
  }),

  // ---------- THIRD FLOOR (3F) ----------
  makeNode('3f-ai-lab', '3F', 'AI Research Lab 301', 'lab', -8.8, -4.8, 8.2, 6.2, { occupancy: 16 }),
  makeNode('3f-class-302', '3F', 'Classroom 302', 'classroom', 0, -4.8, 7.6, 6.2, { occupancy: 22 }),
  makeNode('3f-comp-lab', '3F', 'Computer Lab 303', 'lab', -8.8, 4.8, 8.2, 6.2, { occupancy: 24 }),
  makeNode('3f-studio', '3F', 'Design Studio 304', 'classroom', 0, 4.8, 7.6, 6.2, { occupancy: 14 }),
  makeNode('3f-faculty', '3F', 'Faculty Suite 305', 'office', 7.8, 4.8, 6.4, 6.2, { occupancy: 6 }),
  makeNode('3f-corr-w', '3F', '3F West Corridor', 'corridor', -8.2, 0, 8, 2.8, { occupancy: 3 }),
  makeNode('3f-corr-c', '3F', '3F Central Corridor', 'corridor', 0, 0, 8.4, 2.8, { occupancy: 4 }),
  makeNode('3f-corr-e', '3F', '3F East Corridor', 'corridor', 8.2, 0, 8, 2.8, { occupancy: 3 }),
  makeNode('3f-stair-n', '3F', 'North Stairwell (3F)', 'staircase', -11.5, -6.2, 3.2, 3.2, { accessible: false }),
  makeNode('3f-stair-s', '3F', 'South Stairwell (3F)', 'staircase', 11.5, 6.2, 3.2, 3.2, { accessible: false }),
  makeNode('3f-stair-ext', '3F', 'East Fire Escape (3F)', 'staircase', 10.6, -6.2, 3, 3, { accessible: false }),
  makeNode('3f-elev', '3F', 'Central Elevator (3F)', 'elevator', 11.5, -5.8, 2.6, 2.6, { accessible: true }),

  // ---------- ROOFTOP (R) ----------
  makeNode('r-assembly', 'R', 'Rooftop Safe Assembly Zone', 'refuge', 0, 0, 12, 8.5, {
    occupancy: 0,
    isExit: true,
    exitType: 'refuge_area',
    shortLabel: 'Roof Refuge',
  }),
  makeNode('r-solar', 'R', 'Solar Array Deck', 'utility', 8.5, -4, 7, 5.5, { occupancy: 0 }),
  makeNode('r-penthouse', 'R', 'HVAC Penthouse', 'utility', -8.5, 4, 6.5, 5.5, { occupancy: 0 }),
  makeNode('r-stair-n', 'R', 'North Stair Access (R)', 'staircase', -11.5, -6.2, 3.2, 3.2, { accessible: false }),
  makeNode('r-stair-s', 'R', 'South Stair Access (R)', 'staircase', 11.5, 6.2, 3.2, 3.2, { accessible: false }),
];

// ============================================================
// EDGES — INTRA-FLOOR + INTER-FLOOR CONNECTIONS
// ============================================================

const edges: BuildingEdge[] = [
  // B1
  makeEdge('e-b1-srv-w', 'b1-server', 'b1-corr-w', 5.2, 'door'),
  makeEdge('e-b1-sto-c', 'b1-storage', 'b1-corr-c', 5.0, 'door'),
  makeEdge('e-b1-mep-w', 'b1-mep', 'b1-corr-w', 5.4, 'door'),
  makeEdge('e-b1-prk-c', 'b1-parking', 'b1-corr-c', 6.0, 'door'),
  makeEdge('e-b1-prk-e', 'b1-parking', 'b1-corr-e', 6.2, 'door'),
  makeEdge('e-b1-wc', 'b1-corr-w', 'b1-corr-c', 8.2, 'corridor'),
  makeEdge('e-b1-ce', 'b1-corr-c', 'b1-corr-e', 8.2, 'corridor'),
  makeEdge('e-b1-sn', 'b1-corr-w', 'b1-stair-n', 7.2, 'door', { accessible: false }),
  makeEdge('e-b1-ss', 'b1-corr-e', 'b1-stair-s', 7.2, 'door', { accessible: false }),
  makeEdge('e-b1-elev', 'b1-corr-e', 'b1-elev', 6.8, 'door', { accessible: true }),
  makeEdge('e-b1-exit', 'b1-corr-e', 'b1-exit-ramp', 5.8, 'exit', { accessible: true }),

  // G
  makeEdge('e-g-lec-w', 'g-lecture', 'g-corr-w', 5.2, 'door'),
  makeEdge('e-g-sem-c', 'g-seminar', 'g-corr-c', 5.0, 'door'),
  makeEdge('e-g-adm-w', 'g-admin', 'g-corr-w', 5.2, 'door'),
  makeEdge('e-g-lob-c', 'g-lobby', 'g-corr-c', 4.8, 'corridor'),
  makeEdge('e-g-caf-e', 'g-cafe', 'g-corr-e', 5.0, 'door'),
  makeEdge('e-g-wc', 'g-corr-w', 'g-corr-c', 8.2, 'corridor', { congestion: 0.24 }),
  makeEdge('e-g-ce', 'g-corr-c', 'g-corr-e', 8.2, 'corridor', { congestion: 0.22 }),
  makeEdge('e-g-sn', 'g-corr-w', 'g-stair-n', 7.0, 'door', { accessible: false }),
  makeEdge('e-g-ss', 'g-corr-e', 'g-stair-s', 6.8, 'door', { accessible: false }),
  makeEdge('e-g-sext', 'g-corr-e', 'g-stair-ext', 6.6, 'door', { accessible: false }),
  makeEdge('e-g-elev', 'g-corr-e', 'g-elev', 6.5, 'door', { accessible: true }),
  makeEdge('e-g-ex-main', 'g-corr-e', 'g-exit-main', 5.6, 'exit', { widthMeters: 3.2, accessible: true }),
  makeEdge('e-g-ex-west', 'g-corr-w', 'g-exit-west', 5.6, 'exit', { widthMeters: 2.8, accessible: true }),
  makeEdge('e-g-ex-south', 'g-lobby', 'g-exit-south', 4.6, 'exit', { widthMeters: 2.6, accessible: true }),

  // 1F
  makeEdge('e-1f-c101-w', '1f-class-101', '1f-corr-w', 5.0, 'door'),
  makeEdge('e-1f-phy-c', '1f-physics', '1f-corr-c', 5.0, 'door'),
  makeEdge('e-1f-c102-w', '1f-class-102', '1f-corr-w', 5.0, 'door'),
  makeEdge('e-1f-off-c', '1f-office-104', '1f-corr-c', 5.0, 'door'),
  makeEdge('e-1f-lng-e', '1f-lounge', '1f-corr-e', 5.0, 'door'),
  makeEdge('e-1f-wc', '1f-corr-w', '1f-corr-c', 8.2, 'corridor'),
  makeEdge('e-1f-ce', '1f-corr-c', '1f-corr-e', 8.2, 'corridor'),
  makeEdge('e-1f-sn', '1f-corr-w', '1f-stair-n', 7.0, 'door', { accessible: false }),
  makeEdge('e-1f-ss', '1f-corr-e', '1f-stair-s', 6.8, 'door', { accessible: false }),
  makeEdge('e-1f-sext', '1f-corr-e', '1f-stair-ext', 6.6, 'door', { accessible: false }),
  makeEdge('e-1f-elev', '1f-corr-e', '1f-elev', 6.5, 'door', { accessible: true }),

  // 2F
  makeEdge('e-2f-2a-w', '2f-conf-2a', '2f-corr-w', 5.2, 'door'),
  makeEdge('e-2f-202-w', '2f-class-202', '2f-corr-w', 5.2, 'door'),
  makeEdge('e-2f-chem-c', '2f-chem-lab', '2f-corr-c', 5.0, 'door'),
  makeEdge('e-2f-rob-e', '2f-robotics', '2f-corr-e', 5.2, 'door'),
  makeEdge('e-2f-dean-c', '2f-dean', '2f-corr-c', 5.0, 'door'),
  makeEdge('e-2f-sem-e', '2f-seminar', '2f-corr-e', 5.2, 'door'),
  makeEdge('e-2f-wc', '2f-corr-w', '2f-corr-c', 8.2, 'corridor', { congestion: 0.25 }),
  makeEdge('e-2f-ce', '2f-corr-c', '2f-corr-e', 8.2, 'corridor', { congestion: 0.22 }),
  makeEdge('e-2f-sn', '2f-corr-w', '2f-stair-n', 7.0, 'door', { accessible: false }),
  makeEdge('e-2f-ss', '2f-corr-e', '2f-stair-s', 6.8, 'door', { accessible: false }),
  makeEdge('e-2f-sext', '2f-corr-e', '2f-stair-ext', 6.6, 'door', { accessible: false }),
  makeEdge('e-2f-elev', '2f-corr-e', '2f-elev', 6.5, 'door', { accessible: true }),
  makeEdge('e-2f-refuge', '2f-conf-2a', '2f-refuge', 4.4, 'door', { accessible: true }),

  // 3F
  makeEdge('e-3f-ai-w', '3f-ai-lab', '3f-corr-w', 5.2, 'door'),
  makeEdge('e-3f-302-c', '3f-class-302', '3f-corr-c', 5.0, 'door'),
  makeEdge('e-3f-cmp-w', '3f-comp-lab', '3f-corr-w', 5.2, 'door'),
  makeEdge('e-3f-std-c', '3f-studio', '3f-corr-c', 5.0, 'door'),
  makeEdge('e-3f-fac-e', '3f-faculty', '3f-corr-e', 5.2, 'door'),
  makeEdge('e-3f-wc', '3f-corr-w', '3f-corr-c', 8.2, 'corridor'),
  makeEdge('e-3f-ce', '3f-corr-c', '3f-corr-e', 8.2, 'corridor'),
  makeEdge('e-3f-sn', '3f-corr-w', '3f-stair-n', 7.0, 'door', { accessible: false }),
  makeEdge('e-3f-ss', '3f-corr-e', '3f-stair-s', 6.8, 'door', { accessible: false }),
  makeEdge('e-3f-sext', '3f-corr-e', '3f-stair-ext', 6.6, 'door', { accessible: false }),
  makeEdge('e-3f-elev', '3f-corr-e', '3f-elev', 6.5, 'door', { accessible: true }),

  // Rooftop
  makeEdge('e-r-sn', 'r-stair-n', 'r-assembly', 12.2, 'door', { accessible: false }),
  makeEdge('e-r-ss', 'r-stair-s', 'r-assembly', 12.2, 'door', { accessible: false }),
  makeEdge('e-r-solar', 'r-assembly', 'r-solar', 9.2, 'corridor'),
  makeEdge('e-r-pent', 'r-assembly', 'r-penthouse', 9.2, 'corridor'),

  // Inter-floor North Stairwell (B1 <-> G <-> 1F <-> 2F <-> 3F <-> R)
  makeEdge('e-sn-b1-g', 'b1-stair-n', 'g-stair-n', 8.0, 'staircase', { congestion: 0.14 }),
  makeEdge('e-sn-g-1f', 'g-stair-n', '1f-stair-n', 8.0, 'staircase', { congestion: 0.2 }),
  makeEdge('e-sn-1f-2f', '1f-stair-n', '2f-stair-n', 8.0, 'staircase', { congestion: 0.22 }),
  makeEdge('e-sn-2f-3f', '2f-stair-n', '3f-stair-n', 8.0, 'staircase', { congestion: 0.16 }),
  makeEdge('e-sn-3f-r', '3f-stair-n', 'r-stair-n', 8.5, 'staircase', { congestion: 0.1 }),

  // Inter-floor South Stairwell (B1 <-> G <-> 1F <-> 2F <-> 3F <-> R)
  makeEdge('e-ss-b1-g', 'b1-stair-s', 'g-stair-s', 8.0, 'staircase', { congestion: 0.15 }),
  makeEdge('e-ss-g-1f', 'g-stair-s', '1f-stair-s', 8.0, 'staircase', { congestion: 0.26 }),
  makeEdge('e-ss-1f-2f', '1f-stair-s', '2f-stair-s', 8.0, 'staircase', { congestion: 0.28 }),
  makeEdge('e-ss-2f-3f', '2f-stair-s', '3f-stair-s', 8.0, 'staircase', { congestion: 0.18 }),
  makeEdge('e-ss-3f-r', '3f-stair-s', 'r-stair-s', 8.5, 'staircase', { congestion: 0.1 }),

  // Inter-floor Exterior East Fire Escape (G <-> 1F <-> 2F <-> 3F)
  makeEdge('e-sext-g-1f', 'g-stair-ext', '1f-stair-ext', 9.2, 'exterior_stair', { congestion: 0.08 }),
  makeEdge('e-sext-1f-2f', '1f-stair-ext', '2f-stair-ext', 9.2, 'exterior_stair', { congestion: 0.08 }),
  makeEdge('e-sext-2f-3f', '2f-stair-ext', '3f-stair-ext', 9.2, 'exterior_stair', { congestion: 0.08 }),

  // Inter-floor Elevator (ALWAYS disabled during active fire/smoke!)
  makeEdge('e-el-b1-g', 'b1-elev', 'g-elev', 4.5, 'elevator', { accessible: true }),
  makeEdge('e-el-g-1f', 'g-elev', '1f-elev', 4.5, 'elevator', { accessible: true }),
  makeEdge('e-el-1f-2f', '1f-elev', '2f-elev', 4.5, 'elevator', { accessible: true }),
  makeEdge('e-el-2f-3f', '2f-elev', '3f-elev', 4.5, 'elevator', { accessible: true }),
];

export const COLLEGE_BUILDING: BuildingDefinition = {
  id: 'apex-eng-block',
  name: 'Apex Engineering & Science Block',
  shortName: 'Engineering Block',
  location: 'North Campus · Sector A',
  description:
    'Interactive 6-level college digital twin featuring basement utilities, ground lobby, classrooms, research laboratories, dual stairwells, exterior fire escape, elevator shaft, and rooftop assembly refuge.',
  type: 'University / College',
  source: 'simulated',
  floors,
  nodes,
  edges,
};

export const INITIAL_SIMULATED_HAZARDS: HazardEvent[] = [
  {
    id: 'sim-fire-201',
    buildingId: COLLEGE_BUILDING.id,
    floorId: 'floor-2',
    floorCode: '2F',
    nodeId: '2f-chem-lab',
    nodeName: 'Chemistry Lab 201',
    type: 'fire',
    severity: 'critical',
    temperatureC: 418,
    smokePpm: 680,
    active: true,
    acknowledged: false,
    source: 'simulated',
    description: 'Simulated thermal spike & open flame detected in Chemistry Lab 201 fume hood.',
    timestamp: new Date(Date.now() - 1000 * 42).toISOString(),
  },
  {
    id: 'sim-smoke-2c',
    buildingId: COLLEGE_BUILDING.id,
    floorId: 'floor-2',
    floorCode: '2F',
    nodeId: '2f-corr-e',
    nodeName: '2F East Corridor',
    type: 'smoke',
    severity: 'medium',
    temperatureC: 68,
    smokePpm: 295,
    active: true,
    acknowledged: false,
    source: 'simulated',
    description: 'Simulated elevated smoke drifting eastward from Lab 201 into 2F East Corridor.',
    timestamp: new Date(Date.now() - 1000 * 125).toISOString(),
  },
];

export const HAZARD_SCENARIOS = [
  {
    id: 'classroom-fire',
    label: 'Fire in Classroom',
    description: 'Critical fire inside Classroom 202 (2F West Wing)',
    hazards: [
      {
        nodeId: '2f-class-202',
        type: 'fire' as const,
        severity: 'critical' as const,
        temperatureC: 392,
        smokePpm: 540,
        description: 'Simulated electrical fire inside Classroom 202 projector rig.',
      },
    ],
  },
  {
    id: 'lab-fire',
    label: 'Fire in Laboratory',
    description: 'Chemical fire in Lab 201 with smoke spreading east',
    hazards: [
      {
        nodeId: '2f-chem-lab',
        type: 'fire' as const,
        severity: 'critical' as const,
        temperatureC: 438,
        smokePpm: 720,
        description: 'Simulated chemical ignition in Chemistry Lab 201.',
      },
      {
        nodeId: '2f-corr-e',
        type: 'smoke' as const,
        severity: 'medium' as const,
        temperatureC: 71,
        smokePpm: 310,
        description: 'Simulated heavy smoke migrating through 2F East Corridor.',
      },
    ],
  },
  {
    id: 'corridor-smoke',
    label: 'Smoke in Corridor',
    description: 'Dense smoke reducing visibility in 2F Central Corridor',
    hazards: [
      {
        nodeId: '2f-corr-c',
        type: 'smoke' as const,
        severity: 'high' as const,
        temperatureC: 84,
        smokePpm: 460,
        description: 'Simulated dense smoke filling 2F Central Corridor.',
      },
    ],
  },
  {
    id: 'blocked-stair',
    label: 'Blocked Staircase',
    description: 'North Stairwell (2F) obstructed by debris/heat',
    hazards: [
      {
        nodeId: '2f-stair-n',
        type: 'blocked_staircase' as const,
        severity: 'critical' as const,
        temperatureC: 112,
        smokePpm: 500,
        description: 'Simulated structural blockage rendering North Stairwell impassable.',
      },
    ],
  },
  {
    id: 'multi-hazard',
    label: 'Multiple Simultaneous Hazards',
    description: 'Lab fire + central smoke + North stairwell blocked',
    hazards: [
      {
        nodeId: '2f-chem-lab',
        type: 'fire' as const,
        severity: 'critical' as const,
        temperatureC: 460,
        smokePpm: 780,
        description: 'Simulated major fire in Chemistry Lab 201.',
      },
      {
        nodeId: '2f-corr-c',
        type: 'smoke' as const,
        severity: 'high' as const,
        temperatureC: 92,
        smokePpm: 490,
        description: 'Simulated thick smoke layer across 2F Central Corridor.',
      },
      {
        nodeId: '2f-stair-n',
        type: 'blocked_staircase' as const,
        severity: 'critical' as const,
        temperatureC: 58,
        smokePpm: 380,
        description: 'Simulated fire-door jam blocking North Stairwell.',
      },
    ],
  },
  {
    id: 'sensor-failure',
    label: 'Sensor Failure',
    description: 'Simulated telemetry drop on 1F Physics Lab sensor',
    hazards: [
      {
        nodeId: '1f-physics',
        type: 'sensor_failure' as const,
        severity: 'medium' as const,
        temperatureC: 0,
        smokePpm: 0,
        description: 'Simulated smoke/thermal sensor heartbeat timeout in Physics Lab 103.',
      },
    ],
  },
];

