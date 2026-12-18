import type { BackendStatus, HazardEvent } from '../types/evacuation';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';

async function fetchJson<T>(path: string, init?: RequestInit, timeoutMs = 2600): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(init?.headers ?? {}),
      },
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

export async function checkBackendHealth(): Promise<BackendStatus> {
  const start = performance.now();
  try {
    await fetchJson<{ success: boolean }>('/health');
    const [buildingsRes, hazardsRes] = await Promise.all([
      fetchJson<{ success: boolean; data: Array<{ id: string; name: string }> }>('/buildings').catch(
        () => ({ success: false, data: [] })
      ),
      fetchJson<{ success: boolean; data: Array<{ active: boolean }> }>('/hazards').catch(() => ({
        success: false,
        data: [],
      })),
    ]);
    return {
      connected: true,
      aiAvailable: false,
      latencyMs: Math.round(performance.now() - start),
      lastChecked: new Date().toISOString(),
      buildingsCount: buildingsRes.data?.length ?? 0,
      activeBackendHazards: (hazardsRes.data ?? []).filter((h) => h.active).length,
      message: 'Connected to Express backend API (port 5000)',
    };
  } catch {
    return {
      connected: false,
      aiAvailable: false,
      latencyMs: null,
      lastChecked: new Date().toISOString(),
      buildingsCount: 0,
      activeBackendHazards: 0,
      message: 'Backend offline — running deterministic local simulation engine',
    };
  }
}

export async function fetchBackendBuildings(): Promise<
  Array<{ id: string; name: string; floors: string[] }>
> {
  const res = await fetchJson<{
    success: boolean;
    data: Array<{ id: string; name: string; floors: string[] }>;
  }>('/buildings');
  return res.data ?? [];
}

export async function testBackendEvacuation(algorithm: 'astar' | 'dijkstra' = 'astar') {
  const res = await fetchJson<{
    success: boolean;
    data: {
      distance: number;
      estimatedTime: number;
      risk: string;
      exitNodeId: string;
      algorithm: string;
      nodeIds: string[];
      aiPowered?: boolean;
    };
  }>('/evacuation/calculate', {
    method: 'POST',
    body: JSON.stringify({
      buildingId: 'building-1',
      startNodeId: 'room-201',
      algorithm,
    }),
  });
  return res.data;
}

export async function syncHazardToBackend(hazard: HazardEvent): Promise<boolean> {
  try {
    await fetchJson('/hazards', {
      method: 'POST',
      body: JSON.stringify({
        buildingId: 'building-1',
        floorId: 'floor-1',
        nodeId: 'corridor-1a',
        type:
          hazard.type === 'blocked_staircase'
            ? 'blocked_path'
            : hazard.type === 'sensor_failure'
              ? 'other'
              : hazard.type,
        severity: hazard.severity,
        active: hazard.active,
      }),
    });
    return true;
  } catch {
    return false;
  }
}

