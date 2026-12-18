import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Accessibility,
  AlertTriangle,
  Ban,
  Box,
  Compass,
  Eye,
  EyeOff,
  Flame,
  Layers,
  Map as MapIcon,
  Navigation2,
  RotateCcw,
  Route,
  Thermometer,
  Users,
  Wind,
} from 'lucide-react';
import { useEvacu } from '../context/EvacuContext';
import { BuildingScene3D } from '../components/three/BuildingScene3D';
import { FloorPlan2D } from '../components/three/FloorPlan2D';
import { FloorSelectorRail } from '../components/three/FloorSelectorRail';
import { HAZARD_SCENARIOS } from '../data/collegeBuilding';

export function Demo3DPage() {
  const {
    building,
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
    hazards,
    activeHazards,
    routes,
    recommendedRoute,
    displayedRoute,
    algorithm,
    setAlgorithm,
    accessibilityMode,
    setAccessibilityMode,
    addHazard,
    applyScenario,
    clearAllHazards,
    getNodeById,
  } = useEvacu();

  const [cutawayMode, setCutawayMode] = useState(false);
  const [showAllRoutes, setShowAllRoutes] = useState(false);
  const [cameraPreset, setCameraPreset] = useState<'iso' | 'front' | 'top'>('iso');

  const inspectedNode = inspectedNodeId ? getNodeById(inspectedNodeId) : null;
  const inspectedHazards = inspectedNode
    ? activeHazards.filter((h) => h.nodeId === inspectedNode.id)
    : [];

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">
      {/* Top Toolbar */}
      <div className="mb-5 flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 lg:flex-row lg:items-center lg:justify-between dark:border-white/10 dark:bg-[#0a121e]">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white">
              Interactive 3D Building Explorer
            </h1>
            <span className="badge-simulated">Simulated Digital Twin</span>
          </div>
          <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
            {building.name} · 6 Levels (B1–R) · Orbit, isolate floors, inspect rooms, inject hazards, and visualize AI routes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* 2D / 3D Switch */}
          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-white/15 dark:bg-white/5">
            <button
              type="button"
              onClick={() => setViewMode('3d')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                viewMode === '3d'
                  ? 'bg-brand-emerald text-slate-950'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Box className="h-3.5 w-3.5" /> 3D View
            </button>
            <button
              type="button"
              onClick={() => setViewMode('2d')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                viewMode === '2d'
                  ? 'bg-brand-emerald text-slate-950'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <MapIcon className="h-3.5 w-3.5" /> 2D Plan
            </button>
          </div>

          <button
            type="button"
            onClick={() => setExplodedView(!explodedView)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
              explodedView
                ? 'border-brand-emerald bg-emerald-500/15 text-brand-emeraldDark dark:text-brand-emerald'
                : 'border-slate-200 bg-white text-slate-700 hover:border-brand-emerald/50 dark:border-white/15 dark:bg-white/5 dark:text-slate-200'
            }`}
          >
            <Layers className="h-3.5 w-3.5" /> Exploded
          </button>

          <button
            type="button"
            onClick={() => setCutawayMode(!cutawayMode)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
              cutawayMode
                ? 'border-cyan-400 bg-cyan-500/15 text-cyan-600 dark:text-cyan-300'
                : 'border-slate-200 bg-white text-slate-700 hover:border-cyan-400/50 dark:border-white/15 dark:bg-white/5 dark:text-slate-200'
            }`}
          >
            Cutaway
          </button>

          <button
            type="button"
            onClick={() => setShowAllRoutes(!showAllRoutes)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
              showAllRoutes
                ? 'border-sky-400 bg-sky-500/15 text-sky-600 dark:text-sky-300'
                : 'border-slate-200 bg-white text-slate-700 dark:border-white/15 dark:bg-white/5 dark:text-slate-200'
            }`}
          >
            <Route className="h-3.5 w-3.5" /> All Routes
          </button>

          <Link to="/navigate" className="btn-emerald px-4 py-2 text-xs">
            <Navigation2 className="h-3.5 w-3.5" /> Live Nav
          </Link>
        </div>
      </div>

      {/* Main Grid: Viewport + Sidebar Inspector */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* 3D / 2D Canvas */}
        <div className="relative lg:col-span-8">
          <div className="relative rounded-3xl border border-slate-200 bg-[#060d18] p-2 shadow-xl dark:border-white/15">
            {viewMode === '3d' ? (
              <BuildingScene3D
                building={building}
                activeFloor={activeFloor}
                visibleFloors={visibleFloors}
                explodedView={explodedView}
                cutawayMode={cutawayMode}
                hazards={hazards}
                routes={routes}
                displayedRoute={displayedRoute}
                showAllRoutes={showAllRoutes}
                startNodeId={startNodeId}
                inspectedNodeId={inspectedNodeId}
                onSelectNode={(n) => {
                  setInspectedNodeId(n.id);
                  setActiveFloor(n.floorCode);
                }}
                heightClassName="h-[540px] sm:h-[600px]"
                cameraPreset={cameraPreset}
                showLabels
              />
            ) : (
              <FloorPlan2D
                building={building}
                floorCode={activeFloor}
                hazards={hazards}
                routes={routes}
                displayedRoute={displayedRoute}
                showAllRoutes={showAllRoutes}
                startNodeId={startNodeId}
                inspectedNodeId={inspectedNodeId}
                onSelectNode={(n) => setInspectedNodeId(n.id)}
                heightClassName="h-[540px] sm:h-[600px]"
              />
            )}

            {/* Vertical floor selector rail */}
            <div className="absolute left-4 top-1/2 -translate-y-1/2">
              <FloorSelectorRail
                floors={building.floors}
                activeFloor={activeFloor}
                onSelectFloor={setActiveFloor}
                hazards={hazards}
              />
            </div>

            {/* Camera preset controls (3D only) */}
            {viewMode === '3d' && (
              <div className="absolute right-4 top-4 flex items-center gap-1 rounded-xl border border-white/15 bg-[#070f1c]/85 p-1 backdrop-blur-xl">
                {(['iso', 'front', 'top'] as const).map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setCameraPreset(preset)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold uppercase transition ${
                      cameraPreset === preset
                        ? 'bg-brand-emerald text-slate-950'
                        : 'text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            )}

            {/* Floating route summary pill */}
            {recommendedRoute && (
              <div className="glass-panel-safe absolute bottom-4 right-4 hidden items-center gap-4 px-4 py-2.5 text-white sm:flex">
                <div className="text-xs">
                  <span className="font-bold text-brand-emerald">{recommendedRoute.label}</span>
                  <span className="ml-2 text-slate-300">
                    → {recommendedRoute.exitNode?.shortLabel ?? 'Exit'}
                  </span>
                </div>
                <span className="font-mono text-xs font-bold">{recommendedRoute.distance} m</span>
                <span className="font-mono text-xs text-emerald-200">
                  {recommendedRoute.estimatedTimeSec}s
                </span>
              </div>
            )}
          </div>

          {/* Scenario Quick-Launcher Strip */}
          <div className="mt-4 flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white p-3 dark:border-white/10 dark:bg-[#0a121e]">
            <span className="mr-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
              Simulate Scenario:
            </span>
            {HAZARD_SCENARIOS.map((scn) => (
              <button
                key={scn.id}
                type="button"
                onClick={() => applyScenario(scn.id)}
                className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700 transition hover:border-red-400 hover:text-red-500 dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:hover:border-red-400/60 dark:hover:text-red-300"
              >
                {scn.label}
              </button>
            ))}
            <button
              type="button"
              onClick={clearAllHazards}
              className="ml-auto inline-flex items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-500/20 dark:text-brand-emerald"
            >
              <RotateCcw className="h-3 w-3" /> Clear All
            </button>
          </div>
        </div>

        {/* Right Sidebar: Routing Controls + Floor Visibility + Room Inspector */}
        <div className="space-y-4 lg:col-span-4">
          {/* Routing Settings */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-white/10 dark:bg-[#0a121e]">
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
              <Compass className="h-4 w-4 text-brand-emeraldDark dark:text-brand-emerald" />
              Evacuation Controls
            </h2>

            <div className="mt-3 space-y-3">
              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Start Location (Occupant)
                </label>
                <select
                  value={startNodeId}
                  onChange={(e) => {
                    setStartNodeId(e.target.value);
                    const n = getNodeById(e.target.value);
                    if (n) setActiveFloor(n.floorCode);
                  }}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-900 dark:border-white/15 dark:bg-[#0f1a2b] dark:text-white"
                >
                  {building.nodes
                    .filter((n) => !n.isExit)
                    .map((n) => (
                      <option key={n.id} value={n.id}>
                        [{n.floorCode}] {n.name}
                      </option>
                    ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setAlgorithm('astar')}
                  className={`rounded-xl border py-2 text-xs font-semibold transition ${
                    algorithm === 'astar'
                      ? 'border-brand-emerald bg-emerald-500/15 text-brand-emeraldDark dark:text-brand-emerald'
                      : 'border-slate-200 text-slate-600 dark:border-white/15 dark:text-slate-300'
                  }`}
                >
                  A* Algorithm
                </button>
                <button
                  type="button"
                  onClick={() => setAlgorithm('dijkstra')}
                  className={`rounded-xl border py-2 text-xs font-semibold transition ${
                    algorithm === 'dijkstra'
                      ? 'border-brand-emerald bg-emerald-500/15 text-brand-emeraldDark dark:text-brand-emerald'
                      : 'border-slate-200 text-slate-600 dark:border-white/15 dark:text-slate-300'
                  }`}
                >
                  Dijkstra
                </button>
              </div>

              <button
                type="button"
                onClick={() => setAccessibilityMode(!accessibilityMode)}
                className={`flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
                  accessibilityMode
                    ? 'border-cyan-400 bg-cyan-500/15 text-cyan-700 dark:text-cyan-300'
                    : 'border-slate-200 text-slate-700 dark:border-white/15 dark:text-slate-300'
                }`}
              >
                <span className="inline-flex items-center gap-2">
                  <Accessibility className="h-4 w-4" />
                  Mobility / Accessibility Mode
                </span>
                <span className="rounded-full bg-black/10 px-2 py-0.5 text-[10px] dark:bg-white/10">
                  {accessibilityMode ? 'ON' : 'OFF'}
                </span>
              </button>
            </div>
          </div>

          {/* Floor Visibility Manager */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-white/10 dark:bg-[#0a121e]">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Floor Layers (B1–R)
              </h2>
              <button
                type="button"
                onClick={showAllFloors}
                className="text-[11px] font-semibold text-brand-emeraldDark hover:underline dark:text-brand-emerald"
              >
                Show All
              </button>
            </div>
            <div className="mt-2.5 space-y-1.5">
              {[...building.floors].reverse().map((f) => {
                const vis = visibleFloors[f.code];
                const cnt = activeHazards.filter((h) => h.floorCode === f.code).length;
                return (
                  <div
                    key={f.id}
                    className={`flex items-center justify-between rounded-xl border px-2.5 py-1.5 text-xs ${
                      activeFloor === f.code
                        ? 'border-brand-emerald/50 bg-emerald-500/10'
                        : 'border-slate-200 dark:border-white/10'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setActiveFloor(f.code)}
                      className="flex flex-1 items-center gap-2 text-left"
                    >
                      <span className="font-mono font-bold text-slate-900 dark:text-white">{f.code}</span>
                      <span className="text-slate-600 dark:text-slate-300">{f.name}</span>
                      {cnt > 0 && (
                        <span className="rounded-full bg-red-500/20 px-1.5 py-0.5 text-[10px] font-bold text-red-500">
                          {cnt}
                        </span>
                      )}
                    </button>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => isolateFloor(f.code)}
                        className="rounded px-1.5 py-0.5 text-[10px] font-semibold text-slate-500 hover:bg-slate-200 dark:text-slate-400 dark:hover:bg-white/10"
                        title={`Isolate ${f.name}`}
                      >
                        Solo
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleFloorVisibility(f.code)}
                        className="rounded p-1 text-slate-500 hover:bg-slate-200 dark:text-slate-300 dark:hover:bg-white/10"
                        aria-label={`Toggle ${f.name} visibility`}
                      >
                        {vis ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5 opacity-40" />}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Room Inspector */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-white/10 dark:bg-[#0a121e]">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">Room Inspector</h2>
            {inspectedNode ? (
              <div className="mt-3 space-y-3">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="text-sm font-bold text-slate-900 dark:text-white">
                      {inspectedNode.name}
                    </div>
                    <div className="text-xs capitalize text-slate-500 dark:text-slate-400">
                      Floor {inspectedNode.floorCode} · {inspectedNode.type}
                    </div>
                  </div>
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[10px] text-slate-600 dark:bg-white/10 dark:text-slate-300">
                    {inspectedNode.id}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center text-xs">
                  <div className="rounded-xl bg-slate-50 p-2 dark:bg-white/5">
                    <Thermometer className="mx-auto h-3.5 w-3.5 text-red-400" />
                    <div className="mt-1 font-mono font-bold text-slate-900 dark:text-white">
                      {inspectedHazards[0]?.temperatureC ?? inspectedNode.temperatureC ?? 22}°C
                    </div>
                    <div className="text-[10px] text-slate-500">Temp</div>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-2 dark:bg-white/5">
                    <Wind className="mx-auto h-3.5 w-3.5 text-amber-400" />
                    <div className="mt-1 font-mono font-bold text-slate-900 dark:text-white">
                      {inspectedHazards[0]?.smokePpm ?? inspectedNode.smokePpm ?? 8}
                    </div>
                    <div className="text-[10px] text-slate-500">Smoke ppm</div>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-2 dark:bg-white/5">
                    <Users className="mx-auto h-3.5 w-3.5 text-cyan-400" />
                    <div className="mt-1 font-mono font-bold text-slate-900 dark:text-white">
                      {inspectedNode.occupancy ?? 0}/{inspectedNode.capacity ?? 20}
                    </div>
                    <div className="text-[10px] text-slate-500">Occ.</div>
                  </div>
                </div>

                {inspectedHazards.length > 0 && (
                  <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-2.5 text-xs text-red-700 dark:text-red-200">
                    <div className="flex items-center gap-1.5 font-bold">
                      <AlertTriangle className="h-3.5 w-3.5" />
                      Active Simulated Alert
                    </div>
                    <p className="mt-0.5 text-[11px]">{inspectedHazards[0].description}</p>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2">
                  {!inspectedNode.isExit && (
                    <button
                      type="button"
                      onClick={() => setStartNodeId(inspectedNode.id)}
                      className="col-span-2 rounded-xl bg-cyan-500/15 py-2 text-xs font-semibold text-cyan-700 hover:bg-cyan-500/25 dark:text-cyan-300"
                    >
                      Set as My Start Location
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      addHazard({
                        nodeId: inspectedNode.id,
                        type: 'fire',
                        severity: 'critical',
                      })
                    }
                    className="inline-flex items-center justify-center gap-1 rounded-xl border border-red-500/40 bg-red-500/10 py-2 text-xs font-semibold text-red-600 hover:bg-red-500/20 dark:text-red-300"
                  >
                    <Flame className="h-3.5 w-3.5" /> Sim Fire
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      addHazard({
                        nodeId: inspectedNode.id,
                        type: inspectedNode.type === 'staircase' ? 'blocked_staircase' : 'smoke',
                        severity: inspectedNode.type === 'staircase' ? 'critical' : 'high',
                      })
                    }
                    className="inline-flex items-center justify-center gap-1 rounded-xl border border-amber-500/40 bg-amber-500/10 py-2 text-xs font-semibold text-amber-700 hover:bg-amber-500/20 dark:text-amber-300"
                  >
                    {inspectedNode.type === 'staircase' ? (
                      <>
                        <Ban className="h-3.5 w-3.5" /> Block Stair
                      </>
                    ) : (
                      <>
                        <Wind className="h-3.5 w-3.5" /> Sim Smoke
                      </>
                    )}
                  </button>
                </div>
              </div>
            ) : (
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                Click any room, corridor, or stairwell inside the 3D/2D model to inspect sensors and simulate hazards.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

