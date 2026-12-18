import { Link } from 'react-router-dom';
import {
  Accessibility,
  AlertOctagon,
  ArrowRight,
  CheckCircle2,
  Clock,
  Footprints,
  Layers,
  ShieldAlert,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useEvacu } from '../context/EvacuContext';
import { BuildingScene3D } from '../components/three/BuildingScene3D';
import { FloorPlan2D } from '../components/three/FloorPlan2D';
import { FloorSelectorRail } from '../components/three/FloorSelectorRail';

const CATEGORY_STYLES = {
  recommended: {
    border: 'border-emerald-500/60',
    bg: 'bg-emerald-500/10',
    dot: 'bg-brand-emerald',
    text: 'text-emerald-700 dark:text-brand-emerald',
  },
  alternative: {
    border: 'border-sky-500/50',
    bg: 'bg-sky-500/10',
    dot: 'bg-sky-400',
    text: 'text-sky-700 dark:text-sky-300',
  },
  longer: {
    border: 'border-amber-500/50',
    bg: 'bg-amber-500/10',
    dot: 'bg-amber-400',
    text: 'text-amber-700 dark:text-amber-300',
  },
  blocked: {
    border: 'border-red-500/55',
    bg: 'bg-red-500/10',
    dot: 'bg-red-500',
    text: 'text-red-700 dark:text-red-300',
  },
};

export function RoutesPage() {
  const {
    building,
    activeFloor,
    setActiveFloor,
    visibleFloors,
    viewMode,
    setViewMode,
    startNodeId,
    setStartNodeId,
    hazards,
    routes,
    displayedRoute,
    selectedRouteId,
    setSelectedRouteId,
    algorithm,
    setAlgorithm,
    accessibilityMode,
    setAccessibilityMode,
    getNodeById,
  } = useEvacu();

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-5 flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 lg:flex-row lg:items-center lg:justify-between dark:border-white/10 dark:bg-[#0a121e]">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white">
            Multiple Evacuation Routes Comparison
          </h1>
          <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
            Every route is computed dynamically from the building graph and current hazard state—never hardcoded.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={startNodeId}
            onChange={(e) => {
              setStartNodeId(e.target.value);
              setSelectedRouteId(null);
              const n = getNodeById(e.target.value);
              if (n) setActiveFloor(n.floorCode);
            }}
            className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-900 dark:border-white/15 dark:bg-[#0f1a2b] dark:text-white"
          >
            {building.nodes
              .filter((n) => !n.isExit)
              .map((n) => (
                <option key={n.id} value={n.id}>
                  Start: [{n.floorCode}] {n.name}
                </option>
              ))}
          </select>
          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-white/15 dark:bg-white/5">
            {(['astar', 'dijkstra'] as const).map((a) => (
              <button
                key={a}
                type="button"
                onClick={() => setAlgorithm(a)}
                className={`rounded-lg px-3 py-1 text-xs font-semibold uppercase ${
                  algorithm === a ? 'bg-brand-emerald text-slate-950' : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {a === 'astar' ? 'A*' : 'Dijkstra'}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setAccessibilityMode(!accessibilityMode)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold ${
              accessibilityMode
                ? 'border-cyan-400 bg-cyan-500/15 text-cyan-600 dark:text-cyan-300'
                : 'border-slate-200 text-slate-700 dark:border-white/15 dark:text-slate-300'
            }`}
          >
            <Accessibility className="h-3.5 w-3.5" /> Accessible
          </button>
          <button
            type="button"
            onClick={() => setViewMode(viewMode === '3d' ? '2d' : '3d')}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 dark:border-white/15 dark:bg-white/5 dark:text-white"
          >
            Switch to {viewMode === '3d' ? '2D' : '3D'}
          </button>
        </div>
      </div>

      {/* Route Cards Grid (Ref 2!) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {routes.map((r) => {
          const style = CATEGORY_STYLES[r.category];
          const isSelected = (displayedRoute?.id ?? selectedRouteId) === r.id;
          return (
            <button
              key={r.id}
              type="button"
              onClick={() => setSelectedRouteId(r.id)}
              className={`rounded-2xl border p-4 text-left transition-all ${style.border} ${style.bg} ${
                isSelected ? 'ring-2 ring-brand-emerald shadow-lg' : 'hover:-translate-y-0.5'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
                  <span className={`h-2.5 w-2.5 rounded-full ${style.dot}`} />
                  {r.label}
                </span>
                <span className={`text-[10px] font-bold uppercase ${style.text}`}>
                  {r.safetyStatus}
                </span>
              </div>
              <p className="mt-1 truncate text-xs text-slate-600 dark:text-slate-300">{r.subtitle}</p>
              <div className="mt-4 flex items-baseline justify-between font-mono">
                <span className="text-2xl font-extrabold text-slate-900 dark:text-white">
                  {r.estimatedTimeSec}s
                </span>
                <span className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                  {r.distance} m
                </span>
              </div>
              <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                <span>{r.floorTransitions} floor transition{r.floorTransitions === 1 ? '' : 's'}</span>
                <span className="capitalize">{r.congestionLevel} crowd</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Multi-Route 3D/2D Visualization */}
      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="relative rounded-3xl border border-slate-200 bg-[#060d18] p-2 shadow-xl lg:col-span-7 dark:border-white/15">
          {viewMode === '3d' ? (
            <BuildingScene3D
              building={building}
              activeFloor={activeFloor}
              visibleFloors={visibleFloors}
              hazards={hazards}
              routes={routes}
              displayedRoute={displayedRoute}
              showAllRoutes
              startNodeId={startNodeId}
              heightClassName="h-[460px]"
              cameraPreset="iso"
              showLabels
            />
          ) : (
            <FloorPlan2D
              building={building}
              floorCode={activeFloor}
              hazards={hazards}
              routes={routes}
              displayedRoute={displayedRoute}
              showAllRoutes
              startNodeId={startNodeId}
              heightClassName="h-[460px]"
            />
          )}
          <div className="absolute left-4 top-1/2 -translate-y-1/2">
            <FloorSelectorRail
              floors={building.floors}
              activeFloor={activeFloor}
              onSelectFloor={setActiveFloor}
              hazards={hazards}
            />
          </div>
        </div>

        {/* Selected Route Details */}
        <div className="rounded-3xl border border-slate-200 bg-white p-5 lg:col-span-5 dark:border-white/10 dark:bg-[#0a121e]">
          {displayedRoute ? (
            <>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Selected Path · {displayedRoute.algorithm === 'astar' ? 'A*' : 'Dijkstra'}
                  </span>
                  <h2 className="font-display text-xl font-extrabold text-slate-900 dark:text-white">
                    {displayedRoute.label}
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Destination: {displayedRoute.exitNode?.name ?? 'No Exit'}
                  </p>
                </div>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold uppercase ${
                    displayedRoute.safetyStatus === 'safe'
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-brand-emerald'
                      : displayedRoute.safetyStatus === 'blocked'
                        ? 'bg-red-500/15 text-red-600 dark:text-red-300'
                        : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                  }`}
                >
                  {displayedRoute.safetyStatus === 'safe' ? (
                    <ShieldCheck className="h-3.5 w-3.5" />
                  ) : displayedRoute.safetyStatus === 'blocked' ? (
                    <AlertOctagon className="h-3.5 w-3.5" />
                  ) : (
                    <ShieldAlert className="h-3.5 w-3.5" />
                  )}
                  {displayedRoute.safetyStatus}
                </span>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl bg-slate-50 p-3 dark:bg-white/5">
                  <Footprints className="h-4 w-4 text-brand-emeraldDark dark:text-brand-emerald" />
                  <div className="mt-1 font-mono text-base font-bold">{displayedRoute.distance} m</div>
                  <div className="text-slate-500">Walking Distance</div>
                </div>
                <div className="rounded-xl bg-slate-50 p-3 dark:bg-white/5">
                  <Clock className="h-4 w-4 text-cyan-500" />
                  <div className="mt-1 font-mono text-base font-bold">{displayedRoute.estimatedTimeSec} sec</div>
                  <div className="text-slate-500">Estimated Time</div>
                </div>
                <div className="rounded-xl bg-slate-50 p-3 dark:bg-white/5">
                  <Layers className="h-4 w-4 text-purple-400" />
                  <div className="mt-1 font-mono text-base font-bold">{displayedRoute.floorTransitions}</div>
                  <div className="text-slate-500">Floor Transitions</div>
                </div>
                <div className="rounded-xl bg-slate-50 p-3 dark:bg-white/5">
                  <Users className="h-4 w-4 text-amber-400" />
                  <div className="mt-1 text-base font-bold capitalize">{displayedRoute.congestionLevel}</div>
                  <div className="text-slate-500">Congestion</div>
                </div>
              </div>

              {/* Hazard Exposure Assessment */}
              <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs dark:border-white/10 dark:bg-white/[0.03]">
                <div className="font-bold text-slate-900 dark:text-white">Hazard Exposure Assessment</div>
                {displayedRoute.blockedReason ? (
                  <p className="mt-1 text-red-600 dark:text-red-300">
                    Do NOT use: {displayedRoute.blockedReason}.
                  </p>
                ) : displayedRoute.hazardExposure.length > 0 ? (
                  <ul className="mt-1 list-disc space-y-0.5 pl-4 text-amber-700 dark:text-amber-300">
                    {displayedRoute.hazardExposure.map((tag) => (
                      <li key={tag}>{tag}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-1 flex items-center gap-1.5 text-emerald-700 dark:text-brand-emerald">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Zero active fire or smoke hazards along this path.
                  </p>
                )}
              </div>

              {/* Node Chain */}
              <div className="mt-4">
                <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Graph Path ({displayedRoute.nodes.length} nodes)
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {displayedRoute.nodes.map((n, i) => (
                    <span key={`${n.id}-${i}`} className="inline-flex items-center gap-1">
                      <span className="rounded-lg border border-slate-200 bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-800 dark:border-white/10 dark:bg-white/5 dark:text-slate-200">
                        [{n.floorCode}] {n.shortLabel ?? n.name}
                      </span>
                      {i < displayedRoute.nodes.length - 1 && (
                        <ArrowRight className="h-3 w-3 text-slate-400" />
                      )}
                    </span>
                  ))}
                </div>
              </div>

              {displayedRoute.category !== 'blocked' && (
                <Link to="/navigate" className="btn-emerald mt-5 w-full py-2.5 text-sm">
                  Start Live Navigation <ArrowRight className="h-4 w-4" />
                </Link>
              )}
            </>
          ) : (
            <p className="text-sm text-slate-500">Select a route card above to inspect details.</p>
          )}
        </div>
      </div>
    </div>
  );
}

