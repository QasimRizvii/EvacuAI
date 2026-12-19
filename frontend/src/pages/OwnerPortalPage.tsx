import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Database,
  FileUp,
  History,
  Layers,
  Lock,
  Plus,
  Save,
  ShieldCheck,
  Sparkles,
  Trash2,
  UploadCloud,
  UserCheck,
} from 'lucide-react';
import {
  BUILDING_CATEGORIES,
  type ArchitecturalElement,
  type AuditLogRecord,
  type BuildingCategory,
  type ElementType,
  type OwnerBuilding,
  type OwnerUser,
} from '../types/platform';
import {
  createOwnerBuilding,
  fetchAuditLogs,
  fetchCurrentOwner,
  fetchOwnerBuildings,
  loginOwner,
  registerOwner,
  saveFloorElements,
  setStoredToken,
  uploadFloorplanFile,
  verifyAndUpdateBuilding,
} from '../services/platformClient';
import { GeneratedBuilding3D } from '../components/three/GeneratedBuilding3D';
import {
  analyzeUploadedFloorplanImage,
  buildSampleArchitecturalFloor,
} from '../services/floorplanAnalyzer';

const STATUS_BADGE: Record<string, string> = {
  draft: 'bg-slate-200 text-slate-700 dark:bg-white/10 dark:text-slate-300',
  processing: 'bg-sky-500/15 text-sky-600 dark:text-sky-300',
  awaiting_verification: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
  approved: 'bg-emerald-500/15 text-emerald-700 dark:text-brand-emerald',
  rejected: 'bg-red-500/15 text-red-600 dark:text-red-300',
  suspended: 'bg-rose-500/15 text-rose-700 dark:text-rose-300',
};

const ELEMENT_TYPES: ElementType[] = [
  'wall',
  'room',
  'corridor',
  'door',
  'window',
  'staircase',
  'elevator',
  'exit',
  'extinguisher',
  'alarm',
];

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

export function OwnerPortalPage() {
  const [tab, setTab] = useState<'buildings' | 'editor' | 'audit' | 'training'>('buildings');
  const [user, setUser] = useState<OwnerUser | null>(null);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('register');
  const [authForm, setAuthForm] = useState({ name: '', email: '', phone: '', password: '' });
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [buildings, setBuildings] = useState<OwnerBuilding[]>([]);
  const [selectedBuildingId, setSelectedBuildingId] = useState<string>('');
  const [activeFloorId, setActiveFloorId] = useState<string>('');
  const [selectedElementId, setSelectedElementId] = useState<string | null>(null);
  const [showAll3DFloors, setShowAll3DFloors] = useState(false);
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([]);
  const [scaleInput, setScaleInput] = useState(20);
  const [newElemType, setNewElemType] = useState<ElementType>('exit');
  const [underlayUrl, setUnderlayUrl] = useState<string | null>('/assets/sample-floorplan.jpg');
  const [showUnderlay, setShowUnderlay] = useState(true);
  const [underlayOpacity, setUnderlayOpacity] = useState(0.45);
  const [planWidthM, setPlanWidthM] = useState(22);
  const [planDepthM, setPlanDepthM] = useState(20);

  const [bForm, setBForm] = useState({
    name: '',
    address: '',
    city: '',
    category: 'College' as BuildingCategory,
    floorCount: 4,
    description: '',
    ownerName: '',
    ownerEmail: '',
    ownerPhone: '',
    docsLabel: '',
    photosLabel: '',
  });

  const selectedBuilding = buildings.find((b) => b.id === selectedBuildingId) || buildings[0] || null;
  const activeFloor =
    selectedBuilding?.floors.find((f) => f.id === activeFloorId) ||
    selectedBuilding?.floors[0] ||
    null;
  const selectedElement =
    activeFloor?.elements.find((e) => e.id === selectedElementId) || null;

  const loadWorkspace = useCallback(async () => {
    try {
      const [me, list, logs] = await Promise.all([
        fetchCurrentOwner(),
        fetchOwnerBuildings(),
        fetchAuditLogs(60).catch(() => []),
      ]);
      setUser(me);
      setBuildings(list);
      setAuditLogs(logs);
      if (list.length > 0 && !selectedBuildingId) {
        setSelectedBuildingId(list[0].id);
        setActiveFloorId(list[0].floors[0]?.id || '');
      }
      setErrorMsg(null);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? `${err.message}. Ensure Express backend is running on port 5000.`
          : 'Could not reach backend API.'
      );
    }
  }, [selectedBuildingId]);

  useEffect(() => {
    void loadWorkspace();
  }, [loadWorkspace]);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const u =
        authMode === 'register'
          ? await registerOwner(authForm)
          : await loginOwner({ email: authForm.email, password: authForm.password });
      setUser(u);
      setBForm((p) => ({
        ...p,
        ownerName: p.ownerName || u.name,
        ownerEmail: p.ownerEmail || u.email,
        ownerPhone: p.ownerPhone || u.phone,
      }));
      setStatusMsg(`Signed in as ${u.name} (${u.role}).`);
      await loadWorkspace();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Authentication failed.');
    }
  };

  const handleCreateBuilding = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const created = await createOwnerBuilding({
        name: bForm.name,
        address: bForm.address,
        city: bForm.city,
        category: bForm.category,
        floorCount: bForm.floorCount,
        description: bForm.description,
        ownerName: bForm.ownerName || user?.name,
        ownerEmail: bForm.ownerEmail || user?.email,
        ownerPhone: bForm.ownerPhone || user?.phone,
        photos: bForm.photosLabel ? [bForm.photosLabel] : [],
        verificationDocs: bForm.docsLabel ? [bForm.docsLabel] : [],
      });
      setBuildings((prev) => [created, ...prev]);
      setSelectedBuildingId(created.id);
      setActiveFloorId(created.floors[1]?.id || created.floors[0]?.id || '');
      setBForm({
        name: '',
        address: '',
        city: '',
        category: 'College',
        floorCount: 4,
        description: '',
        ownerName: user?.name || '',
        ownerEmail: user?.email || '',
        ownerPhone: user?.phone || '',
        docsLabel: '',
        photosLabel: '',
      });
      setStatusMsg(
        `Registered "${created.name}" as DRAFT (hidden from public search until verified & approved).`
      );
      setTab('editor');
      void fetchAuditLogs(60).then(setAuditLogs).catch(() => {});
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not register building.');
    }
  };

  const handleLoadSampleDemo = async () => {
    if (!selectedBuilding || !activeFloor) return;
    setErrorMsg(null);
    const demo = buildSampleArchitecturalFloor(activeFloor.id);
    setUnderlayUrl(demo.underlayDataUrl);
    setPlanWidthM(demo.widthMeters);
    setPlanDepthM(demo.depthMeters);
    setShowUnderlay(true);
    setBuildings((prev) =>
      prev.map((b) =>
        b.id !== selectedBuilding.id
          ? b
          : {
              ...b,
              floors: b.floors.map((f) =>
                f.id !== activeFloor.id
                  ? f
                  : {
                      ...f,
                      recognitionEngine: demo.engine,
                      processingStatus: 'awaiting_verification',
                      elements: demo.elements,
                    }
              ),
            }
      )
    );
    setSelectedElementId(null);
    setTab('editor');
    setStatusMsg(`Loaded furnished architectural 3D demo: ${demo.summary}`);
    void saveFloorElements(selectedBuilding.id, activeFloor.id, {
      elements: demo.elements,
      pixelsPerMeter: scaleInput,
      scaleConfirmed: false,
    }).catch(() => {});
  };

  const handleUploadFloorplan = async (file: File | null) => {
    if (!file || !selectedBuilding || !activeFloor) return;
    setErrorMsg(null);
    setStatusMsg(`Analyzing "${file.name}" and extracting walls, rooms & exits...`);
    try {
      const isImage = /\.(png|jpe?g|webp)$/i.test(file.name);
      if (isImage) {
        const cv = await analyzeUploadedFloorplanImage(file, activeFloor.id, planWidthM);
        setUnderlayUrl(cv.underlayDataUrl);
        setPlanWidthM(cv.widthMeters);
        setPlanDepthM(cv.depthMeters);
        setShowUnderlay(true);
        setBuildings((prev) =>
          prev.map((b) =>
            b.id !== selectedBuilding.id
              ? b
              : {
                  ...b,
                  status: 'awaiting_verification',
                  floors: b.floors.map((f) =>
                    f.id !== activeFloor.id
                      ? f
                      : {
                          ...f,
                          recognitionEngine: cv.engine,
                          processingStatus: 'awaiting_verification',
                          elements: cv.elements,
                        }
                  ),
                }
          )
        );
        // Persist original upload + extracted geometry to backend when reachable
        const dataBase64 = file.size <= 10 * 1024 * 1024 ? await fileToBase64(file) : '';
        void uploadFloorplanFile(selectedBuilding.id, activeFloor.id, {
          fileName: file.name,
          mimeType: file.type,
          sizeBytes: file.size,
          dataBase64,
          pixelsPerMeter: scaleInput,
        })
          .then(() =>
            saveFloorElements(selectedBuilding.id, activeFloor.id, {
              elements: cv.elements,
              pixelsPerMeter: scaleInput,
              scaleConfirmed: false,
            })
          )
          .then(() => fetchAuditLogs(60).then(setAuditLogs))
          .catch(() => {});
        setStatusMsg(cv.summary);
        return;
      }

      // Non-image CAD/PDF path (PDF/DXF/IFC -> backend validation & storage)
      const dataBase64 = file.size <= 10 * 1024 * 1024 ? await fileToBase64(file) : '';
      const res = await uploadFloorplanFile(selectedBuilding.id, activeFloor.id, {
        fileName: file.name,
        mimeType: file.type,
        sizeBytes: file.size,
        dataBase64,
        pixelsPerMeter: scaleInput,
      });
      setBuildings((prev) =>
        prev.map((b) => (b.id === res.building.id ? res.building : b))
      );
      setStatusMsg(
        `Uploaded "${file.name}" (${res.floor.recognitionEngine}). CAD/PDF geometry awaits Python AI/DXF parser.`
      );
      void fetchAuditLogs(60).then(setAuditLogs).catch(() => {});
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Floor-plan upload failed.');
    }
  };

  const updateLocalElement = (id: string, patch: Partial<ArchitecturalElement>) => {
    if (!selectedBuilding || !activeFloor) return;
    setBuildings((prev) =>
      prev.map((b) => {
        if (b.id !== selectedBuilding.id) return b;
        return {
          ...b,
          floors: b.floors.map((f) => {
            if (f.id !== activeFloor.id) return f;
            return {
              ...f,
              elements: f.elements.map((el) => (el.id === id ? { ...el, ...patch } : el)),
            };
          }),
        };
      })
    );
  };

  const addLocalElement = () => {
    if (!selectedBuilding || !activeFloor) return;
    const newEl: ArchitecturalElement = {
      id: `${activeFloor.id}-${newElemType}-${Date.now().toString(36)}`,
      type: newElemType,
      floorId: activeFloor.id,
      label: `New ${newElemType}`,
      x: 0,
      z: newElemType === 'wall' ? -4 : 2,
      ...(newElemType === 'wall' ? { x2: 8, z2: -4, height: 3.1, thickness: 0.26 } : { width: newElemType === 'room' ? 6 : 2.6, depth: newElemType === 'room' ? 5 : 2.6 }),
      confidence: 1,
      source: 'owner-added',
    };
    setBuildings((prev) =>
      prev.map((b) =>
        b.id !== selectedBuilding.id
          ? b
          : {
              ...b,
              floors: b.floors.map((f) =>
                f.id !== activeFloor.id ? f : { ...f, elements: [...f.elements, newEl] }
              ),
            }
      )
    );
    setSelectedElementId(newEl.id);
  };

  const deleteLocalElement = (id: string) => {
    if (!selectedBuilding || !activeFloor) return;
    setBuildings((prev) =>
      prev.map((b) =>
        b.id !== selectedBuilding.id
          ? b
          : {
              ...b,
              floors: b.floors.map((f) =>
                f.id !== activeFloor.id
                  ? f
                  : { ...f, elements: f.elements.filter((el) => el.id !== id) }
              ),
            }
      )
    );
    setSelectedElementId(null);
  };

  const handleSaveFloor = async () => {
    if (!selectedBuilding || !activeFloor) return;
    setErrorMsg(null);
    try {
      const res = await saveFloorElements(selectedBuilding.id, activeFloor.id, {
        elements: activeFloor.elements,
        pixelsPerMeter: scaleInput,
        scaleConfirmed: true,
      });
      setBuildings((prev) =>
        prev.map((b) => (b.id === res.building.id ? res.building : b))
      );
      setStatusMsg(`Saved ${activeFloor.elements.length} verified elements on ${activeFloor.name}.`);
      void fetchAuditLogs(60).then(setAuditLogs).catch(() => {});
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Save failed.');
    }
  };

  const handleChecklistToggle = async (key: keyof OwnerBuilding['verificationChecklist']) => {
    if (!selectedBuilding) return;
    setErrorMsg(null);
    try {
      const next = !selectedBuilding.verificationChecklist[key];
      const updated = await verifyAndUpdateBuilding(selectedBuilding.id, {
        checklist: { [key]: next },
      });
      setBuildings((prev) => prev.map((b) => (b.id === updated.id ? updated : b)));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Checklist update failed.');
    }
  };

  const handlePublish = async (status: OwnerBuilding['status']) => {
    if (!selectedBuilding) return;
    setErrorMsg(null);
    try {
      const updated = await verifyAndUpdateBuilding(selectedBuilding.id, { status });
      setBuildings((prev) => prev.map((b) => (b.id === updated.id ? updated : b)));
      setStatusMsg(
        status === 'approved'
          ? `"${updated.name}" is now APPROVED and publicly searchable.`
          : `"${updated.name}" status updated to ${status}.`
      );
      void fetchAuditLogs(60).then(setAuditLogs).catch(() => {});
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not update status.');
    }
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-5 flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 lg:flex-row lg:items-center lg:justify-between dark:border-white/10 dark:bg-[#0a121e]">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white">
              Building Owner Registration &amp; Verification Studio
            </h1>
            <span className="badge-simulated">Prototype Auth &amp; Pipeline</span>
          </div>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            Register buildings, upload floor plans (PDF/JPG/PNG/DXF/IFC), review extracted 2D/3D geometry, and verify safety exits before publishing publicly.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {user && (
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:text-brand-emerald">
              <UserCheck className="h-3.5 w-3.5" />
              {user.name}
              <button
                type="button"
                onClick={() => {
                  setStoredToken(null);
                  setUser(null);
                }}
                className="ml-1 underline opacity-75"
              >
                Sign out
              </button>
            </div>
          )}
          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1 text-xs font-semibold dark:border-white/15 dark:bg-white/5">
            {[
              { id: 'buildings', label: 'Buildings', icon: Building2 },
              { id: 'editor', label: '2D/3D Editor', icon: Layers },
              { id: 'audit', label: 'Audit Logs', icon: History },
              { id: 'training', label: 'AI Training', icon: Database },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id as typeof tab)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition ${
                  tab === t.id
                    ? 'bg-brand-emerald text-slate-950'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <t.icon className="h-3.5 w-3.5" /> {t.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Feedback banners */}
      {errorMsg && (
        <div className="mb-4 flex items-center gap-2 rounded-2xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-xs font-medium text-red-700 dark:text-red-300">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}
      {statusMsg && (
        <div className="mb-4 flex items-center gap-2 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-xs font-medium text-emerald-800 dark:text-emerald-200">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-brand-emerald" />
          <span>{statusMsg}</span>
        </div>
      )}

      {/* TAB 1: BUILDINGS & REGISTRATION */}
      {tab === 'buildings' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: Owner Auth + Register Building Form */}
          <div className="space-y-5 lg:col-span-5">
            {!user && (
              <form
                onSubmit={handleAuth}
                className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-[#0a121e]"
              >
                <div className="flex items-center justify-between">
                  <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                    <Lock className="h-4 w-4 text-brand-emeraldDark dark:text-brand-emerald" />
                    {authMode === 'register' ? 'Owner Account Registration' : 'Owner Sign In'}
                  </h2>
                  <button
                    type="button"
                    onClick={() => setAuthMode((m) => (m === 'register' ? 'login' : 'register'))}
                    className="text-xs font-semibold text-brand-emeraldDark hover:underline dark:text-brand-emerald"
                  >
                    {authMode === 'register' ? 'Already registered?' : 'Create account'}
                  </button>
                </div>
                <div className="mt-3 space-y-2.5 text-xs">
                  {authMode === 'register' && (
                    <input
                      required
                      placeholder="Full Name"
                      value={authForm.name}
                      onChange={(e) => setAuthForm((p) => ({ ...p, name: e.target.value }))}
                      className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 dark:border-white/15 dark:bg-[#0f1a2b]"
                    />
                  )}
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <input
                      required
                      type="email"
                      placeholder="Email"
                      value={authForm.email}
                      onChange={(e) => setAuthForm((p) => ({ ...p, email: e.target.value }))}
                      className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 dark:border-white/15 dark:bg-[#0f1a2b]"
                    />
                    {authMode === 'register' && (
                      <input
                        placeholder="Phone"
                        value={authForm.phone}
                        onChange={(e) => setAuthForm((p) => ({ ...p, phone: e.target.value }))}
                        className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 dark:border-white/15 dark:bg-[#0f1a2b]"
                      />
                    )}
                  </div>
                  <input
                    required
                    type="password"
                    minLength={6}
                    placeholder="Password (min 6 chars)"
                    value={authForm.password}
                    onChange={(e) => setAuthForm((p) => ({ ...p, password: e.target.value }))}
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 dark:border-white/15 dark:bg-[#0f1a2b]"
                  />
                  <button type="submit" className="btn-emerald w-full py-2.5 text-xs">
                    {authMode === 'register' ? 'Create Owner Account' : 'Sign In'}
                  </button>
                </div>
              </form>
            )}

            <form
              onSubmit={handleCreateBuilding}
              className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-[#0a121e]"
            >
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Register New Building
              </h2>
              <p className="mt-0.5 text-[11px] text-slate-500">
                New buildings start as Draft and are hidden from public search until verified.
              </p>
              <div className="mt-3 space-y-2.5 text-xs">
                <input
                  required
                  placeholder="Building Name"
                  value={bForm.name}
                  onChange={(e) => setBForm((p) => ({ ...p, name: e.target.value }))}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 dark:border-white/15 dark:bg-[#0f1a2b]"
                />
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <input
                    required
                    placeholder="Street Address"
                    value={bForm.address}
                    onChange={(e) => setBForm((p) => ({ ...p, address: e.target.value }))}
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 dark:border-white/15 dark:bg-[#0f1a2b]"
                  />
                  <input
                    required
                    placeholder="City"
                    value={bForm.city}
                    onChange={(e) => setBForm((p) => ({ ...p, city: e.target.value }))}
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 dark:border-white/15 dark:bg-[#0f1a2b]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={bForm.category}
                    onChange={(e) =>
                      setBForm((p) => ({ ...p, category: e.target.value as BuildingCategory }))
                    }
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 dark:border-white/15 dark:bg-[#0f1a2b]"
                  >
                    {BUILDING_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    placeholder="Floors"
                    value={bForm.floorCount}
                    onChange={(e) =>
                      setBForm((p) => ({ ...p, floorCount: Number(e.target.value) || 4 }))
                    }
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 dark:border-white/15 dark:bg-[#0f1a2b]"
                  />
                </div>
                <textarea
                  rows={2}
                  placeholder="Building description, primary occupancy, special hazards..."
                  value={bForm.description}
                  onChange={(e) => setBForm((p) => ({ ...p, description: e.target.value }))}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 dark:border-white/15 dark:bg-[#0f1a2b]"
                />
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <input
                    placeholder="Verification Document Name (optional)"
                    value={bForm.docsLabel}
                    onChange={(e) => setBForm((p) => ({ ...p, docsLabel: e.target.value }))}
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 dark:border-white/15 dark:bg-[#0f1a2b]"
                  />
                  <input
                    placeholder="Building Photo Filename (optional)"
                    value={bForm.photosLabel}
                    onChange={(e) => setBForm((p) => ({ ...p, photosLabel: e.target.value }))}
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 dark:border-white/15 dark:bg-[#0f1a2b]"
                  />
                </div>
                <button type="submit" className="btn-emerald w-full py-2.5 text-xs">
                  <Plus className="h-4 w-4" /> Register Building (Draft)
                </button>
              </div>
            </form>
          </div>

          {/* Right: Owner Multi-Building Registry */}
          <div className="space-y-3 lg:col-span-7">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Managed Buildings ({buildings.length})
            </h2>
            {buildings.map((b) => (
              <div
                key={b.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-[#0a121e]"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                      {b.name}
                    </h3>
                    <p className="text-xs text-slate-500">
                      {b.address}{b.city ? `, ${b.city}` : ''} · {b.category} · {b.floors.length} levels
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-bold uppercase ${
                      STATUS_BADGE[b.status] || STATUS_BADGE.draft
                    }`}
                  >
                    {b.status.replace('_', ' ')}
                  </span>
                </div>
                {b.description && (
                  <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">{b.description}</p>
                )}
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedBuildingId(b.id);
                      setActiveFloorId(b.floors[1]?.id || b.floors[0]?.id || '');
                      setTab('editor');
                    }}
                    className="btn-emerald px-4 py-2 text-xs"
                  >
                    <UploadCloud className="h-3.5 w-3.5" /> Upload &amp; Verify Floor Plans
                  </button>
                  {b.status === 'approved' ? (
                    <Link to="/buildings" className="btn-ghost-dark px-4 py-2 text-xs">
                      View Public Profile
                    </Link>
                  ) : (
                    <span className="text-[11px] font-medium text-amber-600 dark:text-amber-300">
                      Hidden from public search until approved
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: FLOOR-PLAN UPLOAD & SYNCHRONIZED 2D/3D VERIFICATION EDITOR */}
      {tab === 'editor' && selectedBuilding && (
        <div className="space-y-5">
          {/* Building + Floor Selector Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-white/10 dark:bg-[#0a121e]">
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={selectedBuilding.id}
                onChange={(e) => {
                  const found = buildings.find((b) => b.id === e.target.value);
                  if (found) {
                    setSelectedBuildingId(found.id);
                    setActiveFloorId(found.floors[0]?.id || '');
                    setSelectedElementId(null);
                  }
                }}
                className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold dark:border-white/15 dark:bg-[#0f1a2b]"
              >
                {buildings.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.status})
                  </option>
                ))}
              </select>
              <div className="flex flex-wrap gap-1">
                {selectedBuilding.floors.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => {
                      setActiveFloorId(f.id);
                      setScaleInput(f.pixelsPerMeter || 20);
                      setSelectedElementId(null);
                    }}
                    className={`rounded-lg px-2.5 py-1.5 font-mono text-xs font-bold transition ${
                      activeFloor?.id === f.id
                        ? 'bg-brand-emerald text-slate-950'
                        : 'bg-slate-100 text-slate-600 dark:bg-white/5 dark:text-slate-300'
                    }`}
                  >
                    {f.code}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <button
                type="button"
                onClick={() => void handleLoadSampleDemo()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-500/50 bg-cyan-500/10 px-3 py-2 font-semibold text-cyan-700 hover:bg-cyan-500/20 dark:text-cyan-300"
              >
                <Sparkles className="h-3.5 w-3.5" /> Try Demo Floor Plan
              </button>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-brand-emerald/60 bg-emerald-500/10 px-3 py-2 font-semibold text-emerald-700 hover:bg-emerald-500/20 dark:text-brand-emerald">
                <FileUp className="h-3.5 w-3.5" />
                Upload Floor Plan
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png,.dxf,.ifc"
                  className="hidden"
                  onChange={(e) => void handleUploadFloorplan(e.target.files?.[0] || null)}
                />
              </label>
              <button
                type="button"
                onClick={() => setShowAll3DFloors((v) => !v)}
                className="rounded-xl border border-slate-300 px-3 py-2 font-semibold dark:border-white/15"
              >
                {showAll3DFloors ? '3D: All Floors' : '3D: Active Floor'}
              </button>
              <button
                type="button"
                onClick={() => void handleSaveFloor()}
                className="btn-emerald px-4 py-2 text-xs"
              >
                <Save className="h-3.5 w-3.5" /> Save Verified Geometry
              </button>
            </div>
          </div>

          {activeFloor && (
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              {/* Synchronized 2D Interactive SVG Editor */}
              <div className="rounded-2xl border border-slate-200 bg-white p-4 lg:col-span-5 dark:border-white/10 dark:bg-[#0a121e]">
                <div className="mb-2 flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-900 dark:text-white">
                    2D Verification Canvas — {activeFloor.name}
                  </span>
                  <span className="font-mono text-[10.5px] text-slate-500">
                    {activeFloor.recognitionEngine}
                  </span>
                </div>
                <svg
                  viewBox="-16 -11 32 22"
                  className="h-[340px] w-full rounded-xl border border-slate-800 bg-[#070d18]"
                >
                  <rect x="-15" y="-10" width="30" height="20" fill="#0d1729" stroke="#334155" strokeWidth="0.15" />
                  {showUnderlay && underlayUrl && (
                    <image
                      href={underlayUrl}
                      x={-planWidthM / 2}
                      y={-planDepthM / 2}
                      width={planWidthM}
                      height={planDepthM}
                      opacity={underlayOpacity}
                      preserveAspectRatio="none"
                    />
                  )}
                  {activeFloor.elements.map((el) => {
                    const isSel = selectedElementId === el.id;
                    if (el.type === 'wall') {
                      return (
                        <line
                          key={el.id}
                          x1={el.x}
                          y1={el.z}
                          x2={el.x2 ?? el.x + 6}
                          y2={el.z2 ?? el.z}
                          stroke={isSel ? '#00e6a0' : '#cbd5e1'}
                          strokeWidth={isSel ? 0.45 : 0.28}
                          className="cursor-pointer"
                          onClick={() => setSelectedElementId(el.id)}
                        />
                      );
                    }
                    const w = el.width ?? 2;
                    const d = el.depth ?? 2;
                    const fill =
                      el.type === 'exit'
                        ? '#00e6a0'
                        : el.type === 'extinguisher'
                          ? '#ef4444'
                          : el.type === 'alarm'
                            ? '#f59e0b'
                            : el.type === 'staircase'
                              ? '#14b8a6'
                              : el.type === 'corridor'
                                ? '#1e293b'
                                : '#1e3a5f';
                    return (
                      <g
                        key={el.id}
                        className="cursor-pointer"
                        onClick={() => setSelectedElementId(el.id)}
                      >
                        <rect
                          x={el.x - w / 2}
                          y={el.z - d / 2}
                          width={w}
                          height={d}
                          rx={0.25}
                          fill={fill}
                          fillOpacity={el.type === 'room' ? 0.65 : 0.9}
                          stroke={isSel ? '#00e6a0' : '#64748b'}
                          strokeWidth={isSel ? 0.25 : 0.08}
                        />
                        <text
                          x={el.x}
                          y={el.z + 0.25}
                          textAnchor="middle"
                          fontSize="0.85"
                          fill="#f8fafc"
                          fontWeight="600"
                        >
                          {el.label.slice(0, 12)}
                        </text>
                      </g>
                    );
                  })}
                </svg>

                {/* Add Element Toolbar */}
                <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                  <select
                    value={newElemType}
                    onChange={(e) => setNewElemType(e.target.value as ElementType)}
                    className="rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 dark:border-white/15 dark:bg-[#0f1a2b]"
                  >
                    {ELEMENT_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={addLocalElement}
                    className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 font-semibold text-white dark:bg-white/15"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Element
                  </button>
                  <div className="ml-auto flex items-center gap-1.5">
                    <span className="text-[11px] text-slate-500">Scale (px/m):</span>
                    <input
                      type="number"
                      min={1}
                      max={200}
                      value={scaleInput}
                      onChange={(e) => setScaleInput(Number(e.target.value) || 20)}
                      className="w-16 rounded-lg border border-slate-300 bg-slate-50 px-2 py-1 font-mono text-xs dark:border-white/15 dark:bg-[#0f1a2b]"
                    />
                  </div>
                </div>
              </div>

              {/* Synchronized Live Parametric 3D Reconstruction */}
              <div className="rounded-2xl border border-slate-200 bg-white p-4 lg:col-span-4 dark:border-white/10 dark:bg-[#0a121e]">
                <div className="mb-2 flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-900 dark:text-white">
                    Live Furnished 3D Model
                  </span>
                  <div className="flex items-center gap-2">
                    <label className="inline-flex cursor-pointer items-center gap-1 text-[10.5px] text-slate-500">
                      <input
                        type="checkbox"
                        checked={showUnderlay}
                        onChange={(e) => setShowUnderlay(e.target.checked)}
                        className="accent-[#00e6a0]"
                      />
                      Underlay
                    </label>
                    <span className="text-[11px] text-slate-500">
                      {activeFloor.elements.length} obj
                    </span>
                  </div>
                </div>
                <GeneratedBuilding3D
                  floors={selectedBuilding.floors}
                  activeFloorId={activeFloor.id}
                  selectedElementId={selectedElementId}
                  onSelectElement={(el) => setSelectedElementId(el.id)}
                  showAllFloors={showAll3DFloors}
                  underlayUrl={underlayUrl}
                  showUnderlay={showUnderlay}
                  underlayOpacity={underlayOpacity}
                  widthMeters={planWidthM}
                  depthMeters={planDepthM}
                  heightClassName="h-[340px]"
                />
                {showUnderlay && underlayUrl && (
                  <div className="mt-2 flex items-center gap-2 text-[10.5px] text-slate-500">
                    <span>Underlay Opacity</span>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={underlayOpacity}
                      onChange={(e) => setUnderlayOpacity(Number(e.target.value))}
                      className="flex-1 accent-[#00e6a0]"
                    />
                  </div>
                )}
                <p className="mt-1.5 text-[11px] text-slate-500">
                  Lit architectural cutaway with walls, furniture, windows, trees, exits, extinguishers &amp; alarms.
                </p>
              </div>

              {/* Element Inspector + Critical Safety Verification Gate */}
              <div className="space-y-4 lg:col-span-3">
                <div className="rounded-2xl border border-slate-200 bg-white p-4 text-xs dark:border-white/10 dark:bg-[#0a121e]">
                  <h3 className="font-bold text-slate-900 dark:text-white">Element Inspector</h3>
                  {selectedElement ? (
                    <div className="mt-2.5 space-y-2">
                      <div className="flex items-center justify-between text-[11px] text-slate-500">
                        <span className="capitalize font-semibold">{selectedElement.type}</span>
                        <span>Conf: {Math.round(selectedElement.confidence * 100)}%</span>
                      </div>
                      <input
                        value={selectedElement.label}
                        onChange={(e) =>
                          updateLocalElement(selectedElement.id, { label: e.target.value })
                        }
                        className="w-full rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 dark:border-white/15 dark:bg-[#0f1a2b]"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <label className="text-[10px] text-slate-500">
                          X (m)
                          <input
                            type="number"
                            step="0.5"
                            value={selectedElement.x}
                            onChange={(e) =>
                              updateLocalElement(selectedElement.id, { x: Number(e.target.value) })
                            }
                            className="mt-0.5 w-full rounded-lg border border-slate-300 bg-slate-50 px-2 py-1 font-mono dark:border-white/15 dark:bg-[#0f1a2b]"
                          />
                        </label>
                        <label className="text-[10px] text-slate-500">
                          Z (m)
                          <input
                            type="number"
                            step="0.5"
                            value={selectedElement.z}
                            onChange={(e) =>
                              updateLocalElement(selectedElement.id, { z: Number(e.target.value) })
                            }
                            className="mt-0.5 w-full rounded-lg border border-slate-300 bg-slate-50 px-2 py-1 font-mono dark:border-white/15 dark:bg-[#0f1a2b]"
                          />
                        </label>
                      </div>
                      <button
                        type="button"
                        onClick={() => deleteLocalElement(selectedElement.id)}
                        className="inline-flex w-full items-center justify-center gap-1 rounded-lg border border-red-500/40 bg-red-500/10 py-1.5 font-semibold text-red-600 dark:text-red-300"
                      >
                        <Trash2 className="h-3 w-3" /> Delete Element
                      </button>
                    </div>
                  ) : (
                    <p className="mt-2 text-[11px] text-slate-500">
                      Click any wall, room, exit, or stair in either the 2D or 3D canvas to edit.
                    </p>
                  )}
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-4 text-xs dark:border-white/10 dark:bg-[#0a121e]">
                  <h3 className="flex items-center gap-1.5 font-bold text-slate-900 dark:text-white">
                    <ShieldCheck className="h-4 w-4 text-brand-emeraldDark dark:text-brand-emerald" />
                    Verification Gate
                  </h3>
                  <div className="mt-2.5 space-y-2">
                    {(
                      [
                        ['scaleConfirmed', 'Scale & dimensions confirmed'],
                        ['exitsVerified', 'Emergency exits verified'],
                        ['staircasesVerified', 'Staircases connected & verified'],
                        ['corridorsConnected', 'Corridor routes verified'],
                        ['ownershipReviewed', 'Ownership docs reviewed'],
                      ] as const
                    ).map(([key, label]) => (
                      <label key={key} className="flex cursor-pointer items-center gap-2">
                        <input
                          type="checkbox"
                          checked={selectedBuilding.verificationChecklist[key]}
                          onChange={() => void handleChecklistToggle(key)}
                          className="h-4 w-4 accent-[#00e6a0]"
                        />
                        <span>{label}</span>
                      </label>
                    ))}
                  </div>
                  <div className="mt-3 flex flex-col gap-2">
                    <button
                      type="button"
                      onClick={() => void handlePublish('approved')}
                      className="btn-emerald w-full py-2 text-xs"
                    >
                      Approve &amp; Publish Publicly
                    </button>
                    <button
                      type="button"
                      onClick={() => void handlePublish('awaiting_verification')}
                      className="rounded-xl border border-slate-300 py-1.5 font-semibold text-slate-700 dark:border-white/15 dark:text-slate-300"
                    >
                      Mark Awaiting Verification
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: AUDIT LOGS */}
      {tab === 'audit' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-[#0a121e]">
          <h2 className="mb-3 text-sm font-bold text-slate-900 dark:text-white">
            Platform Security &amp; Verification Audit Log
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] uppercase text-slate-500 dark:border-white/10">
                  <th className="py-2 pr-4">Time</th>
                  <th className="py-2 pr-4">Action</th>
                  <th className="py-2 pr-4">Actor</th>
                  <th className="py-2 pr-4">Resource</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                {auditLogs.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-4 text-slate-500">
                      No audit events recorded yet. Register a building or upload a floor plan to generate events.
                    </td>
                  </tr>
                ) : (
                  auditLogs.map((l) => (
                    <tr key={l.id}>
                      <td className="py-2 pr-4 font-mono text-[11px] text-slate-500">
                        {new Date(l.timestamp).toLocaleString()}
                      </td>
                      <td className="py-2 pr-4 font-semibold text-slate-900 dark:text-white">
                        {l.action}
                      </td>
                      <td className="py-2 pr-4 text-slate-600 dark:text-slate-300">
                        {l.actor} ({l.role})
                      </td>
                      <td className="py-2 pr-4 font-mono text-[11px] text-slate-500">
                        {l.resourceType}: {l.resourceId}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: AI TRAINING & DATASETS */}
      {tab === 'training' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {[
            {
              name: 'CubiCasa5K',
              status: 'Local dataset copy present in workspace (gitignored)',
              detail: 'Primary vector SVG + raster dataset for walls, rooms, doors, windows, and stairs. Training scripts live in ai-service/floorplan/training/.',
            },
            {
              name: 'RPLAN',
              status: 'Planned evaluation',
              detail: 'Pixel-labeled residential layout dataset for cross-dataset generalization benchmarking once license and download are confirmed.',
            },
            {
              name: 'Structured3D',
              status: 'Planned evaluation',
              detail: 'Synthetic 3D indoor layout corpus useful for validating automated 2D-to-3D wall, door, and room reconstruction accuracy.',
            },
          ].map((ds) => (
            <div
              key={ds.name}
              className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-[#0a121e]"
            >
              <Database className="h-5 w-5 text-brand-emeraldDark dark:text-brand-emerald" />
              <h3 className="mt-3 font-display text-lg font-bold text-slate-900 dark:text-white">
                {ds.name}
              </h3>
              <span className="mt-1 inline-block rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[10.5px] font-semibold text-amber-700 dark:text-amber-300">
                {ds.status}
              </span>
              <p className="mt-2.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {ds.detail}
              </p>
            </div>
          ))}
          <div className="rounded-2xl border border-amber-500/35 bg-amber-500/10 p-4 text-xs text-amber-900 md:col-span-3 dark:text-amber-200">
            <strong>Honest Model Status:</strong> The current live upload pipeline uses deterministic OpenCV/Hough geometric extraction (`ai-service/floorplan/preprocessing/preprocess.py`) and template reconstruction fallback. No accuracy claims are asserted for unexecuted model training runs; `ai-service/floorplan/training/evaluate.py` provides precision/recall/F1 benchmarking ready for future trained weights.
          </div>
        </div>
      )}
    </div>
  );
}

