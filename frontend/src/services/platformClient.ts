import type {
  ArchitecturalElement,
  AuditLogRecord,
  BuildingStatus,
  OwnerBuilding,
  OwnerUser,
  PublicBuildingSummary,
  VerificationChecklist,
} from '../types/platform';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';
const TOKEN_KEY = 'evacuai-owner-token';

export function getStoredToken(): string | null {
  try {
    return window.localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null) {
  try {
    if (token) window.localStorage.setItem(TOKEN_KEY, token);
    else window.localStorage.removeItem(TOKEN_KEY);
  } catch {
    // ignore storage errors
  }
}

async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((init.headers as Record<string, string>) || {}),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${path}`, { ...init, headers });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.success === false) {
    const msg = json?.error?.message || json?.message || `Request failed (${res.status})`;
    throw new Error(msg);
  }
  return json.data as T;
}

export async function registerOwner(payload: {
  name: string;
  email: string;
  phone: string;
  password: string;
}) {
  const data = await apiRequest<{ user: OwnerUser; token: string }>('/owner/auth/register', {
    method: 'POST',
    body: JSON.stringify({ ...payload, role: 'owner' }),
  });
  setStoredToken(data.token);
  return data.user;
}

export async function loginOwner(payload: { email: string; password: string }) {
  const data = await apiRequest<{ user: OwnerUser; token: string }>('/owner/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  setStoredToken(data.token);
  return data.user;
}

export async function fetchCurrentOwner(): Promise<OwnerUser | null> {
  if (!getStoredToken()) return null;
  try {
    return await apiRequest<OwnerUser>('/owner/auth/me');
  } catch {
    return null;
  }
}

export async function fetchOwnerBuildings(): Promise<OwnerBuilding[]> {
  return apiRequest<OwnerBuilding[]>('/owner/buildings');
}

export async function createOwnerBuilding(payload: {
  name: string;
  address: string;
  city: string;
  category: string;
  floorCount: number;
  description: string;
  ownerName?: string;
  ownerEmail?: string;
  ownerPhone?: string;
  photos?: string[];
  verificationDocs?: string[];
}): Promise<OwnerBuilding> {
  return apiRequest<OwnerBuilding>('/owner/buildings', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function uploadFloorplanFile(
  buildingId: string,
  floorId: string,
  payload: {
    fileName: string;
    mimeType: string;
    sizeBytes: number;
    dataBase64?: string;
    pixelsPerMeter: number;
  }
) {
  return apiRequest<{ building: OwnerBuilding; floor: OwnerBuilding['floors'][number] }>(
    `/owner/buildings/${buildingId}/floors/${floorId}/upload`,
    { method: 'POST', body: JSON.stringify(payload) }
  );
}

export async function saveFloorElements(
  buildingId: string,
  floorId: string,
  payload: {
    elements: ArchitecturalElement[];
    pixelsPerMeter: number;
    scaleConfirmed: boolean;
  }
) {
  return apiRequest<{ building: OwnerBuilding; floor: OwnerBuilding['floors'][number] }>(
    `/owner/buildings/${buildingId}/floors/${floorId}/elements`,
    { method: 'PUT', body: JSON.stringify(payload) }
  );
}

export async function verifyAndUpdateBuilding(
  buildingId: string,
  payload: { checklist?: Partial<VerificationChecklist>; status?: BuildingStatus }
): Promise<OwnerBuilding> {
  return apiRequest<OwnerBuilding>(`/owner/buildings/${buildingId}/verify`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function fetchAuditLogs(limit = 50): Promise<AuditLogRecord[]> {
  return apiRequest<AuditLogRecord[]>(`/owner/audit-logs?limit=${limit}`);
}

export async function searchPublicBuildings(params: {
  q?: string;
  city?: string;
  category?: string;
}): Promise<PublicBuildingSummary[]> {
  const sp = new URLSearchParams();
  if (params.q) sp.set('q', params.q);
  if (params.city) sp.set('city', params.city);
  if (params.category && params.category !== 'All') sp.set('category', params.category);
  return apiRequest<PublicBuildingSummary[]>(`/public/buildings/search?${sp.toString()}`);
}

export function subscribeRealtime(
  onEvent: (type: string, data: Record<string, unknown>) => void
): () => void {
  if (typeof window === 'undefined' || typeof EventSource === 'undefined') {
    return () => {};
  }
  const source = new EventSource(`${API_BASE}/realtime/stream`);
  const handler = (type: string) => (ev: MessageEvent) => {
    try {
      onEvent(type, JSON.parse(ev.data));
    } catch {
      // ignore malformed payloads
    }
  };
  source.addEventListener('hazard_update', handler('hazard_update'));
  source.addEventListener('building_updated', handler('building_updated'));
  source.addEventListener('building_status_changed', handler('building_status_changed'));
  source.onerror = () => {
    // Browser will automatically retry when backend comes online
  };
  return () => source.close();
}
