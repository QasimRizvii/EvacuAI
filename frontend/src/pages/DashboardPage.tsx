import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  Building2,
  CheckCircle2,
  DoorOpen,
  Flame,
  Plus,
  RefreshCw,
  RotateCcw,
  Server,
  Shield,
  ShieldAlert,
  Trash2,
  Users,
  Wind,
} from 'lucide-react';
import { useEvacu } from '../context/EvacuContext';
import { FloorPlan2D } from '../components/three/FloorPlan2D';
import { HAZARD_SCENARIOS } from '../data/collegeBuilding';
import { testBackendEvacuation } from '../services/apiClient';
import type { HazardType, Severity, UserRole } from '../types/evacuation';

export function DashboardPage() {
  const {
    building,
    activeFloor,
    setActiveFloor,
    hazards,
    activeHazards,
    emergencyActive,
    routes,
    displayedRoute,
    startNodeId,
    sensors,
    historyLog,
    userRole,
    setUserRole,
    backendStatus,
    refreshBackendStatus,
    addHazard,
    acknowledgeHazard,
    removeHazard,
    applyScenario,
    clearAllHazards,
    evacuatedCount,
    totalOccupancy,
  } = useEvacu();

  const [newNodeId, setNewNodeId] = useState('2f-class-202');
  const [newType, setNewType] = useState<HazardType>('fire');
  const [newSeverity, setNewSeverity] = useState<Severity>('critical');
  const [backendTestMsg, setBackendTestMsg] = useState<string | null>(null);

  const fireAlerts = activeHazards.filter((h) => h.type === 'fire').length;
  const smokeAlerts = activeHazards.filter((h) => h.type === 'smoke').length;
  const blockedCount = routes.filter((r) => r.category === 'blocked').length;
  const exitNodes = building.nodes.filter((n) => n.isExit);
  const faultSensors = sensors.filter((s) => s.status === 'fault').length;
  const onlineSensors = sensors.filter((s) => s.status !== 'fault').length;
  const evacPct = totalOccupancy > 0 ? Math.round((evacuatedCount / totalOccupancy) * 100) : 0;

  const handleCustomHazard = (e: React.FormEvent) => {
    e.preventDefault();
    addHazard({ nodeId: newNodeId, type: newType, severity: newSeverity });
  };

  const handleTestBackendRoute = async () => {
    setBackendTestMsg('Calling POST /api/evacuation/calculate...');
    try {
      const data = await testBackendEvacuation('astar');
      setBackendTestMsg(
        `Backend OK (${data.algorithm}): ${data.nodeIds.length} nodes → ${data.exitNodeId}, dist ${data.distance}m, risk ${data.risk}.`
      );
    } catch {
      setBackendTestMsg(
        'Backend unreachable on localhost:5000. Run "npm run dev" inside EvacuAI/backend to test live API.'
      );
    }
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">
      {/* Header + Role Switcher */}
      <div className="mb-5 flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 lg:flex-row lg:items-center lg:justify-between dark:border-white/10 dark:bg-[#0a121e]">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white">
              Emergency Command Dashboard
            </h1>
            <span className="badge-simulated">Simulated Sensor Data</span>
            <span className={backendStatus.connected ? 'badge-live' : 'badge-simulated'}>
              {backendStatus.connected ? 'Backend Connected' : 'Local Engine'}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
            Prototype role-switched command center (client-side preview roles; no production auth connected yet).
          </p>
        </div>

        {/* Role Tabs */}
        <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-white/15 dark:bg-white/5">
          {(
            [
              { id: 'admin', label: 'Administrator' },
              { id: 'responder', label: 'Responder' },
              { id: 'occupant', label: 'Occupant' },
            ] as Array<{ id: UserRole; label: string }>
          ).map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setUserRole(r.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                userRole === r.id
                  ? 'bg-brand-emerald text-slate-950'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {[
          {
            label: 'Registered Buildings',
            value: String(1 + backendStatus.buildingsCount),
            icon: Building2,
            color: 'text-sky-500',
          },
          {
            label: 'Active Emergencies',
            value: String(activeHazards.length),
            icon: AlertTriangle,
            color: activeHazards.length ? 'text-red-500' : 'text-emerald-500',
          },
          {
            label: 'Fire / Smoke Alerts',
            value: `${fireAlerts} / ${smokeAlerts}`,
            icon: Flame,
            color: 'text-orange-500',
          },
          {
            label: 'Est. Occupancy',
            value: String(totalOccupancy),
            icon: Users,
            color: 'text-cyan-500',
          },
          {
            label: 'Available Exits',
            value: `${exitNodes.length}`,
            icon: DoorOpen,
            color: 'text-brand-emeraldDark dark:text-brand-emerald',
          },
          {
            label: 'Sensor Health',
            value: `${onlineSensors}/${sensors.length}`,
            icon: Activity,
            color: faultSensors > 0 ? 'text-amber-500' : 'text-emerald-500',
          },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-white/10 dark:bg-[#0a121e]"
          >
            <kpi.icon className={`h-4 w-4 ${kpi.color}`} />
            <div className="mt-2 font-mono text-2xl font-extrabold text-slate-900 dark:text-white">
              {kpi.value}
            </div>
            <div className="mt-0.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
              {kpi.label}
            </div>
          </div>
        ))}
      </div>

      {/* Role-specific Occupant Banner */}
      {userRole === 'occupant' && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-4">
          <div className="flex items-center gap-3">
            <Shield className="h-6 w-6 text-brand-emeraldDark dark:text-brand-emerald" />
            <div>
              <div className="text-sm font-bold text-slate-900 dark:text-white">
                Occupant Safety View — {emergencyActive ? 'Evacuation Recommended' : 'All Clear'}
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Follow official alarms first. Current optimal exit:{' '}
                <strong>{displayedRoute?.exitNode?.name ?? 'Main Exit'}</strong> ({displayedRoute?.distance ?? 0} m).
              </p>
            </div>
          </div>
          <Link to="/navigate" className="btn-emerald px-4 py-2 text-xs">
            Open Live Turn-by-Turn Guidance
          </Link>
        </div>
      )}

      {/* Main Content Grid */}
      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left: Simulation Controls (Admin/Responder) + Live Building 2D Map */}
        <div className="space-y-5 lg:col-span-7">
          {userRole !== 'occupant' && (
            <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-white/10 dark:bg-[#0a121e]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  Emergency Simulation Controls
                </h2>
                <button
                  type="button"
                  onClick={clearAllHazards}
                  className="inline-flex items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-3 py-1 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-500/20 dark:text-brand-emerald"
                >
                  <RotateCcw className="h-3 w-3" /> Reset All Clear
                </button>
              </div>

              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {HAZARD_SCENARIOS.map((scn) => (
                  <button
                    key={scn.id}
                    type="button"
                    onClick={() => applyScenario(scn.id)}
                    className="rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-left transition hover:border-red-400/60 hover:bg-red-500/5 dark:border-white/10 dark:bg-white/[0.03] dark:hover:border-red-400/50"
                  >
                    <div className="text-xs font-bold text-slate-900 dark:text-white">{scn.label}</div>
                    <div className="mt-0.5 line-clamp-2 text-[10px] text-slate-500 dark:text-slate-400">
                      {scn.description}
                    </div>
                  </button>
                ))}
              </div>

              {/* Custom Hazard Injector */}
              <form onSubmit={handleCustomHazard} className="mt-4 grid grid-cols-1 gap-2 border-t border-slate-200 pt-3 sm:grid-cols-4 dark:border-white/10">
                <select
                  value={newNodeId}
                  onChange={(e) => setNewNodeId(e.target.value)}
                  className="rounded-xl border border-slate-300 bg-slate-50 px-2.5 py-2 text-xs text-slate-900 sm:col-span-2 dark:border-white/15 dark:bg-[#0f1a2b] dark:text-white"
                >
                  {building.nodes
                    .filter((n) => !n.isExit)
                    .map((n) => (
                      <option key={n.id} value={n.id}>
                        [{n.floorCode}] {n.name}
                      </option>
                    ))}
                </select>
                <select
                  value={newType}
                  onChange={(e) => setNewType(e.target.value as HazardType)}
                  className="rounded-xl border border-slate-300 bg-slate-50 px-2.5 py-2 text-xs text-slate-900 dark:border-white/15 dark:bg-[#0f1a2b] dark:text-white"
                >
                  <option value="fire">Fire</option>
                  <option value="smoke">Smoke</option>
                  <option value="blocked_staircase">Blocked Stair</option>
                  <option value="blocked_path">Blocked Path</option>
                  <option value="sensor_failure">Sensor Failure</option>
                </select>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1 rounded-xl bg-red-600 px-3 py-2 text-xs font-bold text-white hover:bg-red-500"
                >
                  <Plus className="h-3.5 w-3.5" /> Inject Alert
                </button>
                <div className="sm:col-span-4 flex items-center gap-2 text-[11px] text-slate-500">
                  Severity:
                  {(['low', 'medium', 'high', 'critical'] as Severity[]).map((sev) => (
                    <button
                      key={sev}
                      type="button"
                      onClick={() => setNewSeverity(sev)}
                      className={`rounded-full px-2.5 py-0.5 font-semibold capitalize ${
                        newSeverity === sev
                          ? 'bg-red-500/20 text-red-500 ring-1 ring-red-500/50'
                          : 'bg-slate-100 text-slate-600 dark:bg-white/5 dark:text-slate-400'
                      }`}
                    >
                      {sev}
                    </button>
                  ))}
                </div>
              </form>
            </div>
          )}

          {/* Live Floor Overview */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-white/10 dark:bg-[#0a121e]">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Live Building Overview ({activeFloor})
              </h2>
              <div className="flex flex-wrap gap-1">
                {building.floors.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setActiveFloor(f.code)}
                    className={`rounded-lg px-2 py-1 font-mono text-[11px] font-bold ${
                      activeFloor === f.code
                        ? 'bg-brand-emerald text-slate-950'
                        : 'bg-slate-100 text-slate-600 dark:bg-white/5 dark:text-slate-300'
                    }`}
                  >
                    {f.code}
                  </button>
                ))}
              </div>
            </div>
            <FloorPlan2D
              building={building}
              floorCode={activeFloor}
              hazards={hazards}
              routes={routes}
              displayedRoute={displayedRoute}
              showAllRoutes
              startNodeId={startNodeId}
              heightClassName="h-[340px]"
            />
          </div>

          {/* Backend Integration Status Card */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-white/10 dark:bg-[#0a121e]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Server className="h-4 w-4 text-cyan-500" />
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  Express Backend API Integration
                </h2>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => void refreshBackendStatus()}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:border-brand-emerald dark:border-white/15 dark:text-slate-200"
                >
                  <RefreshCw className="h-3 w-3" /> Check Health
                </button>
                <button
                  type="button"
                  onClick={() => void handleTestBackendRoute()}
                  className="rounded-lg bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-white dark:bg-brand-emerald dark:text-slate-950"
                >
                  Test API Route Calc
                </button>
              </div>
            </div>
            <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">
              {backendStatus.message}
              {backendStatus.latencyMs !== null && ` (${backendStatus.latencyMs}ms)`}
            </p>
            {backendTestMsg && (
              <div className="mt-2 rounded-xl bg-slate-100 p-2.5 font-mono text-[11px] text-slate-800 dark:bg-white/5 dark:text-emerald-300">
                {backendTestMsg}
              </div>
            )}
          </div>
        </div>

        {/* Right: Active Alerts, Evacuation Progress, History Log */}
        <div className="space-y-5 lg:col-span-5">
          {/* Evacuation Progress */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-white/10 dark:bg-[#0a121e]">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Evacuation Progress (Simulated)
              </h2>
              <span className="font-mono text-sm font-extrabold text-brand-emeraldDark dark:text-brand-emerald">
                {evacPct}%
              </span>
            </div>
            <div className="mt-2.5 h-3 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-brand-emerald to-cyan-400 transition-all duration-500"
                style={{ width: `${evacPct}%` }}
              />
            </div>
            <div className="mt-2 flex justify-between text-[11px] text-slate-500 dark:text-slate-400">
              <span>{evacuatedCount} accounted safe</span>
              <span>{totalOccupancy - evacuatedCount} remaining inside</span>
              <span>{blockedCount} blocked route{blockedCount === 1 ? '' : 's'}</span>
            </div>
          </div>

          {/* Active Alerts List */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-white/10 dark:bg-[#0a121e]">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                Active Alerts
                <span className="rounded-full bg-red-500/20 px-2 py-0.5 font-mono text-[10px] font-bold text-red-500">
                  {activeHazards.length}
                </span>
              </h2>
            </div>
            <div className="max-h-[260px] space-y-2 overflow-y-auto pr-1">
              {activeHazards.length === 0 ? (
                <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="h-4 w-4" />
                  All zones nominal. No active simulated hazards.
                </div>
              ) : (
                activeHazards.map((h) => (
                  <div
                    key={h.id}
                    className={`rounded-xl border p-3 text-xs ${
                      h.type === 'fire'
                        ? 'border-red-500/40 bg-red-500/10'
                        : 'border-amber-500/40 bg-amber-500/10'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
                        {h.type === 'fire' ? (
                          <Flame className="h-4 w-4 text-red-500" />
                        ) : h.type === 'smoke' ? (
                          <Wind className="h-4 w-4 text-amber-500" />
                        ) : (
                          <ShieldAlert className="h-4 w-4 text-orange-500" />
                        )}
                        {h.nodeName} ({h.floorCode})
                      </div>
                      <span className="rounded bg-black/15 px-1.5 py-0.5 text-[10px] font-bold uppercase dark:bg-white/10">
                        {h.severity}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-700 dark:text-slate-300">
                      {h.description}
                    </p>
                    {userRole !== 'occupant' && (
                      <div className="mt-2 flex items-center gap-2">
                        {!h.acknowledged ? (
                          <button
                            type="button"
                            onClick={() => acknowledgeHazard(h.id)}
                            className="rounded-lg bg-slate-900 px-2.5 py-1 text-[10px] font-semibold text-white dark:bg-white/15"
                          >
                            Acknowledge
                          </button>
                        ) : (
                          <span className="text-[10px] font-semibold text-emerald-600 dark:text-brand-emerald">
                            ✓ Acknowledged
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => removeHazard(h.id)}
                          className="ml-auto inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-semibold text-red-600 hover:bg-red-500/15 dark:text-red-300"
                        >
                          <Trash2 className="h-3 w-3" /> Clear
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Emergency History Log */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-white/10 dark:bg-[#0a121e]">
            <h2 className="mb-2.5 text-sm font-bold text-slate-900 dark:text-white">
              Emergency Event History
            </h2>
            <div className="max-h-[200px] space-y-2 overflow-y-auto pr-1 text-xs">
              {historyLog.slice(0, 10).map((entry) => (
                <div
                  key={entry.id}
                  className="flex items-start justify-between gap-2 rounded-lg bg-slate-50 px-2.5 py-2 dark:bg-white/[0.03]"
                >
                  <div>
                    <span
                      className={`mr-1.5 inline-block h-2 w-2 rounded-full ${
                        entry.severity === 'critical'
                          ? 'bg-red-500'
                          : entry.severity === 'warning'
                            ? 'bg-amber-400'
                            : entry.severity === 'resolved'
                              ? 'bg-brand-emerald'
                              : 'bg-sky-400'
                      }`}
                    />
                    <span className="text-slate-700 dark:text-slate-200">{entry.message}</span>
                  </div>
                  <span className="shrink-0 font-mono text-[10px] text-slate-400">
                    {new Date(entry.timestamp).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Simulated Sensor Health Table */}
      <div className="mt-5 rounded-2xl border border-slate-200 bg-white p-4 dark:border-white/10 dark:bg-[#0a121e]">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            Building Sensor Telemetry
          </h2>
          <span className="badge-simulated">All Readings Simulated</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500 dark:border-white/10">
                <th className="py-2 pr-4">Sensor ID</th>
                <th className="py-2 pr-4">Location</th>
                <th className="py-2 pr-4">Floor</th>
                <th className="py-2 pr-4">Type</th>
                <th className="py-2 pr-4">Temp</th>
                <th className="py-2 pr-4">Smoke</th>
                <th className="py-2 pr-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/5">
              {sensors.slice(0, 14).map((s) => (
                <tr key={s.id} className="text-slate-700 dark:text-slate-300">
                  <td className="py-2 pr-4 font-mono text-[11px]">{s.id}</td>
                  <td className="py-2 pr-4 font-medium text-slate-900 dark:text-white">{s.nodeName}</td>
                  <td className="py-2 pr-4 font-mono">{s.floorCode}</td>
                  <td className="py-2 pr-4 capitalize">{s.sensorType}</td>
                  <td className="py-2 pr-4 font-mono">{s.status === 'fault' ? '--' : `${s.temperatureC}°C`}</td>
                  <td className="py-2 pr-4 font-mono">{s.status === 'fault' ? '--' : `${s.smokePpm} ppm`}</td>
                  <td className="py-2 pr-4">
                    <span
                      className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                        s.status === 'alert'
                          ? 'bg-red-500/20 text-red-500'
                          : s.status === 'fault'
                            ? 'bg-amber-500/20 text-amber-500'
                            : 'bg-emerald-500/15 text-emerald-600 dark:text-brand-emerald'
                      }`}
                    >
                      {s.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

