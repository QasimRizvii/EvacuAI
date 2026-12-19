import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  COLLEGE_BUILDING,
  HAZARD_SCENARIOS,
  INITIAL_SIMULATED_HAZARDS,
} from '../data/collegeBuilding';
import {
  calculateEvacuationRoutes,
  isEmergencyActive,
} from '../services/routingEngine';
import { checkBackendHealth, syncHazardToBackend } from '../services/apiClient';
import { subscribeRealtime } from '../services/platformClient';
import type {
  BackendStatus,
  BuildingDefinition,
  BuildingNode,
  EvaluatedRoute,
  FloorCode,
  HazardEvent,
  HazardType,
  HistoryLogEntry,
  RoutingAlgorithm,
  SensorReading,
  Severity,
  UserRole,
} from '../types/evacuation';

interface EvacuContextValue {
  building: BuildingDefinition;
  selectedBuildingId: string;
  setSelectedBuildingId: (id: string) => void;
  activeFloor: FloorCode;
  setActiveFloor: (floor: FloorCode) => void;
  visibleFloors: Record<FloorCode, boolean>;
  toggleFloorVisibility: (floor: FloorCode) => void;
  showAllFloors: () => void;
  isolateFloor: (floor: FloorCode) => void;
  explodedView: boolean;
  setExplodedView: (v: boolean) => void;
  viewMode: '3d' | '2d';
  setViewMode: (mode: '3d' | '2d') => void;
  startNodeId: string;
  setStartNodeId: (id: string) => void;
  inspectedNodeId: string | null;
  setInspectedNodeId: (id: string | null) => void;
  selectedRouteId: string | null;
  setSelectedRouteId: (id: string | null) => void;
  algorithm: RoutingAlgorithm;
  setAlgorithm: (algo: RoutingAlgorithm) => void;
  accessibilityMode: boolean;
  setAccessibilityMode: (enabled: boolean) => void;
  hazards: HazardEvent[];
  activeHazards: HazardEvent[];
  emergencyActive: boolean;
  routes: EvaluatedRoute[];
  recommendedRoute: EvaluatedRoute | null;
  displayedRoute: EvaluatedRoute | null;
  sensors: SensorReading[];
  historyLog: HistoryLogEntry[];
  userRole: UserRole;
  setUserRole: (role: UserRole) => void;
  backendStatus: BackendStatus;
  refreshBackendStatus: () => Promise<void>;
  addHazard: (payload: {
    nodeId: string;
    type: HazardType;
    severity: Severity;
    description?: string;
    temperatureC?: number;
    smokePpm?: number;
  }) => void;
  toggleHazardActive: (id: string) => void;
  acknowledgeHazard: (id: string) => void;
  removeHazard: (id: string) => void;
  applyScenario: (scenarioId: string) => void;
  clearAllHazards: () => void;
  getNodeById: (id: string) => BuildingNode | undefined;
  evacuatedCount: number;
  totalOccupancy: number;
  watchDemoOpen: boolean;
  setWatchDemoOpen: (open: boolean) => void;
}

const EvacuContext = createContext<EvacuContextValue | undefined>(undefined);

const ALL_VISIBLE: Record<FloorCode, boolean> = {
  B1: true,
  G: true,
  '1F': true,
  '2F': true,
  '3F': true,
  R: true,
};

function makeLog(
  severity: HistoryLogEntry['severity'],
  actor: string,
  message: string,
  simulated = true
): HistoryLogEntry {
  return {
    id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: new Date().toISOString(),
    severity,
    actor,
    message,
    simulated,
  };
}

export function EvacuProvider({ children }: { children: ReactNode }) {
  const building = COLLEGE_BUILDING;
  const [selectedBuildingId, setSelectedBuildingId] = useState(building.id);
  const [activeFloor, setActiveFloor] = useState<FloorCode>('2F');
  const [visibleFloors, setVisibleFloors] = useState<Record<FloorCode, boolean>>(ALL_VISIBLE);
  const [explodedView, setExplodedView] = useState(false);
  const [viewMode, setViewMode] = useState<'3d' | '2d'>('3d');
  const [startNodeId, setStartNodeId] = useState('2f-conf-2a');
  const [inspectedNodeId, setInspectedNodeId] = useState<string | null>('2f-chem-lab');
  const [selectedRouteId, setSelectedRouteId] = useState<string | null>(null);
  const [algorithm, setAlgorithm] = useState<RoutingAlgorithm>('astar');
  const [accessibilityMode, setAccessibilityMode] = useState(false);
  const [hazards, setHazards] = useState<HazardEvent[]>(INITIAL_SIMULATED_HAZARDS);
  const [userRole, setUserRole] = useState<UserRole>('admin');
  const [watchDemoOpen, setWatchDemoOpen] = useState(false);

  const [historyLog, setHistoryLog] = useState<HistoryLogEntry[]>([
    makeLog(
      'critical',
      'Simulation Engine',
      'Simulated fire alert triggered in Chemistry Lab 201 (2F). AI recalculated evacuation paths.'
    ),
    makeLog(
      'warning',
      'Simulation Engine',
      'Elevated smoke (295 ppm) simulated in 2F East Corridor. Elevators locked out.'
    ),
    makeLog(
      'info',
      'System',
      'EvacuAI prototype initialized with 6-level college digital twin (B1–R).'
    ),
  ]);

  const [backendStatus, setBackendStatus] = useState<BackendStatus>({
    connected: false,
    aiAvailable: false,
    latencyMs: null,
    lastChecked: new Date().toISOString(),
    buildingsCount: 0,
    activeBackendHazards: 0,
    message: 'Checking Express backend connection...',
  });

  const refreshBackendStatus = useCallback(async () => {
    const status = await checkBackendHealth();
    setBackendStatus(status);
  }, []);

  useEffect(() => {
    void refreshBackendStatus();
  }, [refreshBackendStatus]);

  // Subscribe to real-time SSE updates when backend API is online
  useEffect(() => {
    if (!backendStatus.connected) return;
    const unsubscribe = subscribeRealtime((eventType, payload) => {
      setHistoryLog((prev) => [
        makeLog(
          eventType === 'hazard_update' ? 'warning' : 'info',
          'Real-Time SSE',
          `Live update (${eventType}): ${String(payload.name || payload.status || payload.action || 'state refreshed')}`,
          false
        ),
        ...prev,
      ]);
    });
    return unsubscribe;
  }, [backendStatus.connected]);

  const getNodeById = useCallback(
    (id: string) => building.nodes.find((n) => n.id === id),
    [building.nodes]
  );

  const activeHazards = useMemo(() => hazards.filter((h) => h.active), [hazards]);
  const emergencyActive = useMemo(() => isEmergencyActive(activeHazards), [activeHazards]);

  const routes = useMemo(() => {
    return calculateEvacuationRoutes(building, startNodeId, activeHazards, {
      algorithm,
      accessibilityMode,
      avoidSmoke: true,
    });
  }, [building, startNodeId, activeHazards, algorithm, accessibilityMode]);

  const recommendedRoute = useMemo(
    () => routes.find((r) => r.category === 'recommended') ?? routes[0] ?? null,
    [routes]
  );

  const displayedRoute = useMemo(() => {
    if (selectedRouteId) {
      const found = routes.find((r) => r.id === selectedRouteId);
      if (found) return found;
    }
    return recommendedRoute;
  }, [routes, selectedRouteId, recommendedRoute]);

  const sensors = useMemo<SensorReading[]>(() => {
    const monitoredTypes = new Set(['classroom', 'lab', 'corridor', 'conference', 'staircase', 'lobby']);
    const monitored = building.nodes.filter((n) => monitoredTypes.has(n.type));
    const hazardByNode = new Map<string, HazardEvent>();
    for (const h of activeHazards) {
      hazardByNode.set(h.nodeId, h);
    }

    return monitored.map((node, idx) => {
      const haz = hazardByNode.get(node.id);
      const sensorType: SensorReading['sensorType'] =
        node.type === 'lab'
          ? 'flame'
          : node.type === 'corridor'
            ? 'smoke'
            : node.type === 'staircase'
              ? 'door'
              : 'thermal';

      let status: SensorReading['status'] = 'online';
      let temp = node.temperatureC ?? 22 + (idx % 4);
      let smoke = node.smokePpm ?? 6 + (idx % 12);

      if (haz) {
        if (haz.type === 'sensor_failure') {
          status = 'fault';
          temp = 0;
          smoke = 0;
        } else {
          status = 'alert';
          temp = haz.temperatureC ?? (haz.type === 'fire' ? 395 : 74);
          smoke = haz.smokePpm ?? (haz.type === 'fire' ? 620 : 320);
        }
      }

      return {
        id: `SNS-${String(idx + 101)}`,
        nodeId: node.id,
        nodeName: node.name,
        floorCode: node.floorCode,
        sensorType,
        temperatureC: temp,
        smokePpm: smoke,
        batteryPct: status === 'fault' ? 0 : 84 + (idx % 16),
        status,
        lastUpdated: haz?.timestamp ?? new Date().toISOString(),
        simulated: true,
      };
    });
  }, [building.nodes, activeHazards]);

  const totalOccupancy = useMemo(
    () => building.nodes.reduce((sum, n) => sum + (n.occupancy ?? 0), 0),
    [building.nodes]
  );

  // Realistic simulated evacuation progress based on active emergency
  const evacuatedCount = useMemo(() => {
    if (!emergencyActive) return 0;
    const ratio = activeHazards.some((h) => h.acknowledged) ? 0.68 : 0.42;
    return Math.round(totalOccupancy * ratio);
  }, [emergencyActive, activeHazards, totalOccupancy]);

  const toggleFloorVisibility = useCallback((floor: FloorCode) => {
    setVisibleFloors((prev) => ({ ...prev, [floor]: !prev[floor] }));
  }, []);

  const showAllFloors = useCallback(() => {
    setVisibleFloors(ALL_VISIBLE);
  }, []);

  const isolateFloor = useCallback((floor: FloorCode) => {
    setActiveFloor(floor);
    setVisibleFloors({
      B1: floor === 'B1',
      G: floor === 'G',
      '1F': floor === '1F',
      '2F': floor === '2F',
      '3F': floor === '3F',
      R: floor === 'R',
    });
  }, []);

  const addHazard = useCallback(
    (payload: {
      nodeId: string;
      type: HazardType;
      severity: Severity;
      description?: string;
      temperatureC?: number;
      smokePpm?: number;
    }) => {
      const node = building.nodes.find((n) => n.id === payload.nodeId);
      if (!node) return;
      const event: HazardEvent = {
        id: `sim-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        buildingId: building.id,
        floorId: node.floorId,
        floorCode: node.floorCode,
        nodeId: node.id,
        nodeName: node.name,
        type: payload.type,
        severity: payload.severity,
        temperatureC:
          payload.temperatureC ?? (payload.type === 'fire' ? 405 : payload.type === 'smoke' ? 78 : 26),
        smokePpm:
          payload.smokePpm ?? (payload.type === 'fire' ? 650 : payload.type === 'smoke' ? 360 : 40),
        active: true,
        acknowledged: false,
        source: 'simulated',
        description:
          payload.description ??
          `Simulated ${payload.type.replace('_', ' ')} (${payload.severity}) reported at ${node.name}.`,
        timestamp: new Date().toISOString(),
      };

      setHazards((prev) => [event, ...prev]);
      setActiveFloor(node.floorCode);
      setInspectedNodeId(node.id);
      setSelectedRouteId(null);
      setHistoryLog((prev) => [
        makeLog(
          payload.severity === 'critical' || payload.type === 'fire' ? 'critical' : 'warning',
          userRole === 'admin' ? 'Administrator (Sim)' : 'Responder (Sim)',
          `${event.description} Routes automatically recalculated.`
        ),
        ...prev,
      ]);

      if (backendStatus.connected) {
        void syncHazardToBackend(event);
      }
    },
    [building, backendStatus.connected, userRole]
  );

  const toggleHazardActive = useCallback((id: string) => {
    setHazards((prev) => prev.map((h) => (h.id === id ? { ...h, active: !h.active } : h)));
    setSelectedRouteId(null);
  }, []);

  const acknowledgeHazard = useCallback((id: string) => {
    setHazards((prev) => prev.map((h) => (h.id === id ? { ...h, acknowledged: true } : h)));
    setHistoryLog((prev) => [
      makeLog('info', 'Command Desk', `Alert ${id} acknowledged by operator.`),
      ...prev,
    ]);
  }, []);

  const removeHazard = useCallback((id: string) => {
    setHazards((prev) => prev.filter((h) => h.id !== id));
    setSelectedRouteId(null);
    setHistoryLog((prev) => [
      makeLog('resolved', 'Command Desk', `Simulated hazard ${id} cleared. Graph updated.`),
      ...prev,
    ]);
  }, []);

  const applyScenario = useCallback(
    (scenarioId: string) => {
      const scenario = HAZARD_SCENARIOS.find((s) => s.id === scenarioId);
      if (!scenario) return;
      const newEvents: HazardEvent[] = scenario.hazards.map((hz, i) => {
        const node = building.nodes.find((n) => n.id === hz.nodeId)!;
        return {
          id: `scn-${scenarioId}-${Date.now()}-${i}`,
          buildingId: building.id,
          floorId: node.floorId,
          floorCode: node.floorCode,
          nodeId: node.id,
          nodeName: node.name,
          type: hz.type,
          severity: hz.severity,
          temperatureC: hz.temperatureC,
          smokePpm: hz.smokePpm,
          active: true,
          acknowledged: false,
          source: 'simulated',
          description: hz.description,
          timestamp: new Date().toISOString(),
        };
      });

      setHazards(newEvents);
      if (newEvents[0]) {
        setActiveFloor(newEvents[0].floorCode);
        setInspectedNodeId(newEvents[0].nodeId);
      }
      setSelectedRouteId(null);
      setHistoryLog((prev) => [
        makeLog(
          scenarioId === 'sensor-failure' ? 'warning' : 'critical',
          'Scenario Engine',
          `Activated "${scenario.label}" — ${scenario.description}.`
        ),
        ...prev,
      ]);
    },
    [building]
  );

  const clearAllHazards = useCallback(() => {
    setHazards([]);
    setSelectedRouteId(null);
    setHistoryLog((prev) => [
      makeLog('resolved', 'Command Desk', 'All simulated hazards cleared. Building status nominal.'),
      ...prev,
    ]);
  }, []);

  const value: EvacuContextValue = {
    building,
    selectedBuildingId,
    setSelectedBuildingId,
    activeFloor,
    setActiveFloor,
    visibleFloors,
    toggleFloorVisibility,
    showAllFloors,
    isolateFloor,
    explodedView,
    setExplodedView,
    viewMode,
    setViewMode,
    startNodeId,
    setStartNodeId,
    inspectedNodeId,
    setInspectedNodeId,
    selectedRouteId,
    setSelectedRouteId,
    algorithm,
    setAlgorithm,
    accessibilityMode,
    setAccessibilityMode,
    hazards,
    activeHazards,
    emergencyActive,
    routes,
    recommendedRoute,
    displayedRoute,
    sensors,
    historyLog,
    userRole,
    setUserRole,
    backendStatus,
    refreshBackendStatus,
    addHazard,
    toggleHazardActive,
    acknowledgeHazard,
    removeHazard,
    applyScenario,
    clearAllHazards,
    getNodeById,
    evacuatedCount,
    totalOccupancy,
    watchDemoOpen,
    setWatchDemoOpen,
  };

  return <EvacuContext.Provider value={value}>{children}</EvacuContext.Provider>;
}

export function useEvacu() {
  const ctx = useContext(EvacuContext);
  if (!ctx) throw new Error('useEvacu must be used inside EvacuProvider');
  return ctx;
}

