export type FloorCode = 'B1' | 'G' | '1F' | '2F' | '3F' | 'R';

export type NodeType =
  | 'classroom'
  | 'lab'
  | 'office'
  | 'lobby'
  | 'conference'
  | 'corridor'
  | 'junction'
  | 'staircase'
  | 'elevator'
  | 'exit'
  | 'refuge'
  | 'utility';

export type HazardType =
  | 'fire'
  | 'smoke'
  | 'blocked_path'
  | 'blocked_staircase'
  | 'sensor_failure'
  | 'structural_damage';

export type Severity = 'low' | 'medium' | 'high' | 'critical';

export type RoutingAlgorithm = 'astar' | 'dijkstra';

export type UserRole = 'admin' | 'responder' | 'occupant';

export interface BuildingNode {
  id: string;
  floorId: string;
  floorCode: FloorCode;
  name: string;
  shortLabel?: string;
  type: NodeType;
  /** 3D coordinates in meters (X = East/West, Y = Height, Z = North/South) */
  x: number;
  y: number;
  z: number;
  /** Room footprint for 3D geometry & 2D SVG rendering */
  width: number;
  depth: number;
  capacity?: number;
  occupancy?: number;
  accessible?: boolean;
  isExit?: boolean;
  exitType?: 'main_exit' | 'emergency_exit' | 'accessible_exit' | 'refuge_area';
  temperatureC?: number;
  smokePpm?: number;
  sensorStatus?: 'online' | 'fault' | 'alert';
}

export interface BuildingEdge {
  id: string;
  from: string;
  to: string;
  distance: number;
  travelTime: number;
  bidirectional: boolean;
  kind: 'corridor' | 'door' | 'staircase' | 'elevator' | 'exterior_stair' | 'exit';
  widthMeters?: number;
  congestion?: number; // 0..1
  blocked?: boolean;
  accessible?: boolean;
}

export interface BuildingFloor {
  id: string;
  code: FloorCode;
  name: string;
  level: number;
  elevation: number;
  height: number;
  width: number;
  depth: number;
}

export interface BuildingDefinition {
  id: string;
  name: string;
  shortName: string;
  location: string;
  description: string;
  type: string;
  source: 'simulated' | 'backend';
  floors: BuildingFloor[];
  nodes: BuildingNode[];
  edges: BuildingEdge[];
}

export interface HazardEvent {
  id: string;
  buildingId: string;
  floorId: string;
  floorCode: FloorCode;
  nodeId: string;
  nodeName: string;
  type: HazardType;
  severity: Severity;
  temperatureC?: number;
  smokePpm?: number;
  active: boolean;
  acknowledged: boolean;
  source: 'simulated' | 'manual' | 'backend';
  description: string;
  timestamp: string;
}

export interface SensorReading {
  id: string;
  nodeId: string;
  nodeName: string;
  floorCode: FloorCode;
  sensorType: 'smoke' | 'thermal' | 'flame' | 'door';
  temperatureC: number;
  smokePpm: number;
  batteryPct: number;
  status: 'online' | 'alert' | 'fault';
  lastUpdated: string;
  simulated: true;
}

export interface NavigationInstruction {
  stepNumber: number;
  action: 'start' | 'straight' | 'left' | 'right' | 'stairs_down' | 'stairs_up' | 'exit' | 'refuge';
  title: string;
  detail: string;
  distanceMeters: number;
  fromNodeId: string;
  toNodeId: string;
  floorCode: FloorCode;
  icon: 'start' | 'up' | 'left' | 'right' | 'stairs' | 'exit' | 'shield';
}

export interface EvaluatedRoute {
  id: string;
  category: 'recommended' | 'alternative' | 'longer' | 'blocked';
  label: string;
  subtitle: string;
  nodeIds: string[];
  nodes: BuildingNode[];
  exitNode: BuildingNode | null;
  distance: number;
  estimatedTimeSec: number;
  floorTransitions: number;
  cost: number;
  riskScore: number; // 0..1
  safetyStatus: 'safe' | 'caution' | 'unsafe' | 'blocked';
  congestionLevel: 'low' | 'moderate' | 'high';
  hazardExposure: string[];
  blockedReason?: string;
  instructions: NavigationInstruction[];
  algorithm: RoutingAlgorithm;
  accessibilityCompliant: boolean;
}

export interface RouteOptions {
  algorithm: RoutingAlgorithm;
  accessibilityMode: boolean;
  avoidSmoke?: boolean;
  sourceLabel?: string;
}

export interface HistoryLogEntry {
  id: string;
  timestamp: string;
  severity: 'info' | 'warning' | 'critical' | 'resolved';
  actor: string;
  message: string;
  simulated: boolean;
}

export interface BackendStatus {
  connected: boolean;
  aiAvailable: boolean;
  latencyMs: number | null;
  lastChecked: string;
  buildingsCount: number;
  activeBackendHazards: number;
  message: string;
}

