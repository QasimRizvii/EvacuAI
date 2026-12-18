import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Accessibility,
  Activity,
  AlertTriangle,
  ArrowRight,
  Box,
  CheckCircle2,
  ChevronRight,
  Clock,
  Cpu,
  Flame,
  Layers,
  MapPin,
  Navigation2,
  Play,
  Route,
  Send,
  Shield,
  ShieldCheck,
  Volume2,
  Wind,
} from 'lucide-react';
import { useEvacu } from '../context/EvacuContext';
import { BuildingScene3D } from '../components/three/BuildingScene3D';
import { FloorSelectorRail } from '../components/three/FloorSelectorRail';

const FEATURES = [
  {
    icon: Flame,
    title: 'Real-Time Fire Alerts',
    desc: 'Instant alerts for heat spikes, open flame, and smoke levels from building sensors.',
    tint: 'bg-red-500/10 text-red-500 dark:bg-red-500/15 dark:text-red-400',
  },
  {
    icon: Route,
    title: 'AI Optimized Safe Routes',
    desc: 'A* and Dijkstra graph engines avoid fire, dense smoke, congestion, and blocked paths.',
    tint: 'bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/15 dark:text-brand-emerald',
  },
  {
    icon: Box,
    title: '3D Building Visualization',
    desc: 'Interactive multi-floor React Three Fiber model with inspectable rooms and corridors.',
    tint: 'bg-blue-500/10 text-blue-600 dark:bg-blue-500/15 dark:text-sky-400',
  },
  {
    icon: Layers,
    title: 'Multi-Floor Navigation',
    desc: 'Guides occupants safely across staircases and fire escapes from Basement to Rooftop.',
    tint: 'bg-purple-500/10 text-purple-600 dark:bg-purple-500/15 dark:text-purple-400',
  },
  {
    icon: Volume2,
    title: 'Voice and Visual Guidance',
    desc: 'Step-by-step directional arrows plus Web Speech voice instructions during emergencies.',
    tint: 'bg-amber-500/10 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400',
  },
  {
    icon: Accessibility,
    title: 'Accessibility Support',
    desc: 'Mobility-aware routing excludes stairs and highlights refuge bays and accessible ramps.',
    tint: 'bg-cyan-500/10 text-cyan-600 dark:bg-cyan-500/15 dark:text-cyan-400',
  },
];

const HOW_STEPS = [
  {
    number: 1,
    badgeColor: 'bg-red-500 text-white',
    title: 'Fire Detected',
    desc: 'System receives real-time or simulated fire, smoke, and thermal anomaly alerts.',
    border: 'border-red-500/30',
    icon: Flame,
    bgVisual: 'from-red-950 via-[#2a0c10] to-[#0b1320]',
    accent: '#ef4444',
  },
  {
    number: 2,
    badgeColor: 'bg-blue-500 text-white',
    title: 'AI Analyzes Building Conditions',
    desc: 'Graph routing avoids hazards, blocked staircases, smoke, and locks out elevators.',
    border: 'border-blue-500/30',
    icon: Cpu,
    bgVisual: 'from-sky-950 via-[#0c1d35] to-[#0b1320]',
    accent: '#38bdf8',
  },
  {
    number: 3,
    badgeColor: 'bg-brand-emerald text-slate-950',
    title: 'Occupants Receive Evacuation Guidance',
    desc: 'Clear glowing 3D arrows, floor-by-floor steps, and voice prompts guide movement.',
    border: 'border-emerald-500/30',
    icon: Navigation2,
    bgVisual: 'from-emerald-950 via-[#07261c] to-[#0b1320]',
    accent: '#16e088',
  },
  {
    number: 4,
    badgeColor: 'bg-purple-500 text-white',
    title: 'Occupants Reach a Safe Exit',
    desc: 'Auto-recalculation keeps routes safe if conditions shift until reaching an assembly zone.',
    border: 'border-purple-500/30',
    icon: ShieldCheck,
    bgVisual: 'from-purple-950 via-[#1f1035] to-[#0b1320]',
    accent: '#a855f7',
  },
];

export function HomePage() {
  const {
    building,
    activeFloor,
    setActiveFloor,
    visibleFloors,
    hazards,
    activeHazards,
    routes,
    recommendedRoute,
    displayedRoute,
    startNodeId,
    inspectedNodeId,
    setInspectedNodeId,
    setWatchDemoOpen,
    backendStatus,
    applyScenario,
  } = useEvacu();

  const [contactForm, setContactForm] = useState({ name: '', email: '', org: '', message: '' });
  const [contactSubmitted, setContactSubmitted] = useState(false);

  const primaryFire = activeHazards.find((h) => h.type === 'fire') ?? activeHazards[0];

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactForm.name.trim() || !contactForm.email.trim()) return;
    setContactSubmitted(true);
  };

  return (
    <div className="min-h-screen">
      {/* ============================================================ */}
      {/* HERO SECTION — Dark architectural showcase matching Refs 1-3 */}
      {/* ============================================================ */}
      <section className="relative overflow-hidden border-b border-slate-200 bg-[#050b14] text-white dark:border-white/10">
        {/* Background gradient & grid texture */}
        <div
          className="pointer-events-none absolute inset-0 bg-grid-dark opacity-50"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -left-40 top-10 h-96 w-96 rounded-full bg-brand-emerald/15 blur-[130px]"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute right-0 top-0 h-[520px] w-[520px] rounded-full bg-cyan-500/10 blur-[140px]"
          aria-hidden="true"
        />

        <div className="relative mx-auto grid max-w-[1440px] grid-cols-1 items-center gap-8 px-4 pb-16 pt-10 sm:px-6 lg:grid-cols-12 lg:px-8 lg:pb-20 lg:pt-12">
          {/* LEFT COLUMN: Headline, Copy, CTAs, Metrics */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55 }}
            className="lg:col-span-5"
          >
            <div className="mb-5 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] font-semibold uppercase tracking-widest text-slate-200">
                <Flame className="h-3.5 w-3.5 text-red-400" />
                AI-Powered Fire Evacuation System
              </span>
              <span className={backendStatus.connected ? 'badge-live' : 'badge-simulated'}>
                <span className="h-1.5 w-1.5 rounded-full bg-current animate-pulse" />
                {backendStatus.connected ? 'API Live' : 'Simulated Twin'}
              </span>
            </div>

            <h1 className="font-display text-4xl font-extrabold leading-[1.06] tracking-tight text-white sm:text-5xl xl:text-[3.5rem]">
              Find the Safest Exit.{' '}
              <span className="block bg-gradient-to-r from-brand-emerald via-[#3ef4aa] to-cyan-400 bg-clip-text text-transparent">
                Save Lives.
              </span>
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
              EvacuAI uses real-time fire detection, artificial intelligence and interactive 3D
              building maps to guide occupants through the safest available evacuation route.
            </p>

            {/* Primary CTA Buttons */}
            <div className="mt-7 flex flex-wrap items-center gap-3.5">
              <Link
                to="/demo"
                className="btn-emerald group px-7 py-3.5 text-sm shadow-emerald-glow sm:text-base"
              >
                <span>Explore 3D Demo</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
              <button
                type="button"
                onClick={() => setWatchDemoOpen(true)}
                className="inline-flex items-center gap-2.5 rounded-full border border-white/25 bg-white/5 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur-md transition hover:bg-white/10 sm:text-base"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full border border-white/40">
                  <Play className="h-3 w-3 fill-white" />
                </span>
                Watch Demo
              </button>
            </div>

            {/* Key Value Badges Row (matching Reference 1 & 2) */}
            <div className="mt-9 grid grid-cols-2 gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4 backdrop-blur-md sm:grid-cols-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-red-500/15 text-red-400">
                  <Flame className="h-4 w-4" />
                </span>
                <div className="text-[11px] leading-tight">
                  <div className="font-bold text-white">Real-Time</div>
                  <div className="text-slate-400">Fire Alerts</div>
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-brand-emerald">
                  <Shield className="h-4 w-4" />
                </span>
                <div className="text-[11px] leading-tight">
                  <div className="font-bold text-white">AI Optimized</div>
                  <div className="text-slate-400">Safe Routes</div>
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-400">
                  <Box className="h-4 w-4" />
                </span>
                <div className="text-[11px] leading-tight">
                  <div className="font-bold text-white">Multi-Floor</div>
                  <div className="text-slate-400">3D Building</div>
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-purple-500/15 text-purple-400">
                  <Activity className="h-4 w-4" />
                </span>
                <div className="text-[11px] leading-tight">
                  <div className="font-bold text-white">&lt; 2s Calc</div>
                  <div className="text-slate-400">A* / Dijkstra</div>
                </div>
              </div>
            </div>
          </motion.div>

          {/* RIGHT COLUMN: Live Interactive 3D Building + Floating Glass Cards */}
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="relative lg:col-span-7"
          >
            <div className="relative rounded-3xl border border-white/15 bg-[#060d18] p-2 shadow-2xl">
              <BuildingScene3D
                building={building}
                activeFloor={activeFloor}
                visibleFloors={visibleFloors}
                hazards={hazards}
                routes={routes}
                displayedRoute={displayedRoute}
                startNodeId={startNodeId}
                inspectedNodeId={inspectedNodeId}
                onSelectNode={(n) => {
                  setInspectedNodeId(n.id);
                  setActiveFloor(n.floorCode);
                }}
                heightClassName="h-[430px] sm:h-[500px]"
                cameraPreset="iso"
                autoRotate={false}
              />

              {/* Floor Selector Rail (matching Ref 2 & 3) */}
              <div className="absolute left-4 top-1/2 -translate-y-1/2">
                <FloorSelectorRail
                  floors={building.floors}
                  activeFloor={activeFloor}
                  onSelectFloor={setActiveFloor}
                  hazards={hazards}
                  compact
                />
              </div>

              {/* Floating Emergency Alert Card (top-right, matching Ref 1 & 2) */}
              {primaryFire ? (
                <div className="glass-panel-alert absolute right-4 top-4 max-w-[240px] p-3 text-white">
                  <div className="flex items-start gap-2.5">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-red-500/20 text-red-400">
                      <AlertTriangle className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-red-200">
                          {primaryFire.type === 'fire' ? 'Fire Detected' : 'Hazard Alert'}
                        </span>
                        <span className="text-[10px] text-red-300/80">SIM</span>
                      </div>
                      <p className="mt-0.5 truncate text-[11px] text-red-100/90">
                        {primaryFire.floorCode} · {primaryFire.nodeName}
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="glass-panel-safe absolute right-4 top-4 p-3 text-xs text-emerald-100">
                  <span className="font-bold">All Floors Clear</span> · No active simulated fires
                </div>
              )}

              {/* Floating Safest Route Card (bottom-right, matching Ref 1 & 2) */}
              {recommendedRoute && (
                <div className="glass-panel-safe absolute bottom-4 left-4 right-4 flex flex-wrap items-center justify-between gap-3 p-3.5 text-white sm:left-auto sm:min-w-[330px]">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-emerald/20 text-brand-emerald">
                      <Navigation2 className="h-4 w-4" />
                    </span>
                    <div>
                      <div className="text-xs font-bold text-brand-emerald">
                        {recommendedRoute.label} Route Found
                      </div>
                      <div className="text-[11px] text-emerald-100/80">
                        → {recommendedRoute.exitNode?.name ?? 'Safe Exit'}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 text-right font-mono">
                    <div>
                      <div className="text-sm font-bold text-white">{recommendedRoute.distance} m</div>
                      <div className="text-[10px] text-slate-300">Distance</div>
                    </div>
                    <div>
                      <div className="text-sm font-bold text-white">{recommendedRoute.estimatedTimeSec}s</div>
                      <div className="text-[10px] text-slate-300">ETA</div>
                    </div>
                    <div>
                      <div className="text-sm font-bold text-white">
                        {recommendedRoute.floorTransitions}
                      </div>
                      <div className="text-[10px] text-slate-300">Floors</div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Quick interactive scenario switcher below 3D hero */}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
              <span>Drag to orbit · Scroll to zoom · Click any room to inspect</span>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => applyScenario('lab-fire')}
                  className="rounded-full border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] text-slate-200 hover:border-red-400/50 hover:text-red-300"
                >
                  Sim: Lab Fire
                </button>
                <button
                  type="button"
                  onClick={() => applyScenario('blocked-stair')}
                  className="rounded-full border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] text-slate-200 hover:border-amber-400/50 hover:text-amber-300"
                >
                  Sim: Blocked Stair
                </button>
                <button
                  type="button"
                  onClick={() => applyScenario('multi-hazard')}
                  className="rounded-full border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] text-slate-200 hover:border-emerald-400/50 hover:text-brand-emerald"
                >
                  Sim: Multi-Hazard
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ============================================================ */}
      {/* FEATURE HIGHLIGHTS STRIP (6 Features — Refs 1 & 3)           */}
      {/* ============================================================ */}
      <section
        id="features"
        className="mx-auto max-w-[1440px] px-4 py-14 sm:px-6 lg:px-8"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          {FEATURES.map((f) => {
            const Icon = f.icon;
            return (
              <div
                key={f.title}
                className="group rounded-2xl border border-slate-200 bg-white p-4 transition-all hover:-translate-y-0.5 hover:border-brand-emerald/50 hover:shadow-lg dark:border-white/10 dark:bg-[#0b131f]"
              >
                <span className={`inline-flex h-11 w-11 items-center justify-center rounded-xl ${f.tint}`}>
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="mt-3 text-sm font-bold text-slate-900 dark:text-white">{f.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  {f.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* ============================================================ */}
      {/* 3-COLUMN INTERACTIVE PREVIEW GRID (Refs 2 & 3)               */}
      {/* ============================================================ */}
      <section className="mx-auto max-w-[1440px] px-4 pb-16 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Card 1: 3D Building Overview */}
          <div className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-[#0a121e]">
            <div>
              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  3D Building Overview
                </h3>
                <span className="badge-simulated">6 Floors</span>
              </div>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                Explore floors, rooms, stairs, exits, and live simulated fire conditions.
              </p>

              <div className="mt-4 space-y-2">
                {[...building.floors].reverse().map((floor) => {
                  const alerts = activeHazards.filter((h) => h.floorCode === floor.code);
                  const hasFire = alerts.some((h) => h.type === 'fire');
                  const hasWarn = alerts.length > 0 && !hasFire;
                  return (
                    <button
                      key={floor.id}
                      type="button"
                      onClick={() => setActiveFloor(floor.code)}
                      className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left text-xs transition ${
                        activeFloor === floor.code
                          ? 'border-brand-emerald/60 bg-emerald-500/10'
                          : 'border-slate-200 bg-slate-50 hover:bg-slate-100 dark:border-white/10 dark:bg-white/[0.03] dark:hover:bg-white/[0.06]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-900 font-mono text-[11px] font-bold text-white dark:bg-white/10">
                          {floor.code}
                        </span>
                        <span className="font-semibold text-slate-800 dark:text-slate-100">
                          {floor.name}
                        </span>
                      </div>
                      {hasFire ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-red-500/15 px-2 py-0.5 text-[10px] font-bold text-red-500">
                          <Flame className="h-3 w-3" /> Fire
                        </span>
                      ) : hasWarn ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-500">
                          <Wind className="h-3 w-3" /> Smoke/Alert
                        </span>
                      ) : (
                        <span className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                          Safe
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
            <Link
              to="/demo"
              className="mt-5 inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-slate-800 dark:bg-brand-emerald dark:text-slate-950 dark:hover:bg-brand-emeraldGlow"
            >
              View Full 3D Model <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {/* Card 2: Multiple Route Options */}
          <div className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-[#0a121e]">
            <div>
              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  Multiple Route Options
                </h3>
                <span className="font-mono text-[10px] font-semibold uppercase text-brand-emeraldDark dark:text-brand-emerald">
                  Real Graph
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                Computed directly from the building graph using current hazard conditions.
              </p>

              <div className="mt-4 space-y-2.5">
                {routes.slice(0, 4).map((r) => {
                  const styleMap = {
                    recommended: 'border-emerald-500/50 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
                    alternative: 'border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-300',
                    longer: 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300',
                    blocked: 'border-red-500/45 bg-red-500/10 text-red-700 dark:text-red-300',
                  };
                  return (
                    <div
                      key={r.id}
                      className={`flex items-center justify-between rounded-2xl border p-3 ${styleMap[r.category]}`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold">{r.label}</div>
                        <div className="truncate text-[11px] opacity-85">{r.subtitle}</div>
                      </div>
                      <div className="ml-3 text-right font-mono">
                        <div className="text-xs font-bold">{r.estimatedTimeSec}s</div>
                        <div className="text-[10px] opacity-80">{r.distance} m</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
            <Link
              to="/routes"
              className="mt-5 inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-semibold text-slate-900 transition hover:border-brand-emerald dark:border-white/15 dark:bg-white/5 dark:text-white"
            >
              Compare All Routes <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {/* Card 3: Live Navigation View */}
          <div className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-[#0a121e]">
            <div>
              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  Live Navigation View
                </h3>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-600 dark:text-brand-emerald">
                  <Volume2 className="h-3 w-3" /> Voice Ready
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                Follow step-by-step guidance from your current room to the nearest safe exit.
              </p>

              <div className="mt-4 space-y-2">
                {(recommendedRoute?.instructions ?? []).slice(1, 5).map((step) => (
                  <div
                    key={step.stepNumber}
                    className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-2.5 dark:border-white/10 dark:bg-[#0d1726]"
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-emerald/15 text-brand-emeraldDark dark:text-brand-emerald">
                      {step.action === 'exit' ? (
                        <MapPin className="h-4 w-4" />
                      ) : step.action === 'stairs_down' || step.action === 'stairs_up' ? (
                        <Layers className="h-4 w-4" />
                      ) : (
                        <Navigation2 className="h-4 w-4" />
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                        {step.title}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {step.distanceMeters > 0 ? `${step.distanceMeters} m · ` : ''}Floor {step.floorCode}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Mini Progress Stepper (Ref 2 & 3) */}
              <div className="mt-4 flex items-center justify-between text-[10px] font-medium text-slate-500 dark:text-slate-400">
                <span className="flex items-center gap-1 text-brand-emeraldDark dark:text-brand-emerald">
                  <span className="h-2 w-2 rounded-full bg-brand-emerald" /> Detected
                </span>
                <span className="h-0.5 flex-1 mx-1.5 bg-brand-emerald/60" />
                <span className="flex items-center gap-1 text-brand-emeraldDark dark:text-brand-emerald">
                  <span className="h-2 w-2 rounded-full bg-brand-emerald" /> Calculated
                </span>
                <span className="h-0.5 flex-1 mx-1.5 bg-brand-emerald/60" />
                <span className="flex items-center gap-1 font-bold text-slate-900 dark:text-white">
                  <span className="h-2.5 w-2.5 rounded-full bg-brand-emerald ring-4 ring-brand-emerald/25" /> Navigating
                </span>
                <span className="h-0.5 flex-1 mx-1.5 bg-slate-300 dark:bg-white/15" />
                <span>Exit</span>
              </div>
            </div>

            <Link
              to="/navigate"
              className="mt-5 inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-semibold text-slate-900 transition hover:border-brand-emerald dark:border-white/15 dark:bg-white/5 dark:text-white"
            >
              Open Live Navigation <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* ============================================================ */}
      {/* HOW IT WORKS — 4-Step Section (Matching Ref 1!)              */}
      {/* ============================================================ */}
      <section
        id="how-it-works"
        className="border-y border-slate-200 bg-white py-16 dark:border-white/10 dark:bg-[#070d18]"
      >
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-3">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500 dark:text-brand-emerald">
                How It Works
              </p>
              <h2 className="mt-2 font-display text-3xl font-extrabold leading-tight text-slate-900 dark:text-white">
                From Detection to{' '}
                <span className="text-brand-emeraldDark dark:text-brand-emerald">Safe Exit</span>
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                EvacuAI continuously evaluates building conditions, processes hazard telemetry, and
                dynamically guides every occupant to the safest available exit.
              </p>
              <Link
                to="/dashboard"
                className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-emeraldDark hover:underline dark:text-brand-emerald"
              >
                Open Emergency Dashboard <ChevronRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-9 xl:grid-cols-4">
              {HOW_STEPS.map((s) => {
                const Icon = s.icon;
                return (
                  <div
                    key={s.number}
                    className={`relative rounded-2xl border bg-slate-50 p-3 dark:bg-[#0b1322] ${s.border}`}
                  >
                    <div
                      className={`relative flex h-32 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br ${s.bgVisual}`}
                    >
                      <span
                        className={`absolute left-2.5 top-2.5 flex h-7 w-7 items-center justify-center rounded-lg text-xs font-extrabold ${s.badgeColor}`}
                      >
                        {s.number}
                      </span>
                      <div
                        className="absolute inset-0 opacity-20"
                        style={{
                          backgroundImage: `radial-gradient(circle at 60% 50%, ${s.accent}, transparent 65%)`,
                        }}
                      />
                      <Icon className="relative h-12 w-12" style={{ color: s.accent }} />
                    </div>
                    <h3 className="mt-3 text-sm font-bold text-slate-900 dark:text-white">
                      {s.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                      {s.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================ */}
      {/* ABOUT & CONTACT SECTIONS                                     */}
      {/* ============================================================ */}
      <section
        id="about"
        className="mx-auto max-w-[1440px] px-4 py-16 sm:px-6 lg:px-8"
      >
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="rounded-3xl border border-slate-200 bg-white p-8 lg:col-span-6 dark:border-white/10 dark:bg-[#0a121e]">
            <span className="badge-live">About EvacuAI</span>
            <h2 className="mt-3 font-display text-3xl font-extrabold text-slate-900 dark:text-white">
              Human-First Emergency Intelligence
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Traditional exit signs point everyone to the same door—even when fire or smoke blocks
              the path ahead. EvacuAI pairs a structured multi-floor building graph with
              deterministic A* and Dijkstra hazard-aware routing, real-time 3D visualization, and
              accessibility-first guidance.
            </p>
            <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {[
                { icon: ShieldCheck, text: 'Never routes through confirmed fire zones' },
                { icon: Accessibility, text: 'Stair-free accessible refuge routing' },
                { icon: Clock, text: 'Instant recalculation when hazards change' },
                { icon: CheckCircle2, text: 'Honest simulated vs. live telemetry badges' },
              ].map((item) => (
                <div
                  key={item.text}
                  className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs font-medium text-slate-700 dark:border-white/10 dark:bg-white/[0.03] dark:text-slate-200"
                >
                  <item.icon className="mt-0.5 h-4 w-4 shrink-0 text-brand-emeraldDark dark:text-brand-emerald" />
                  <span>{item.text}</span>
                </div>
              ))}
            </div>
          </div>

          <div
            id="contact"
            className="rounded-3xl border border-slate-200 bg-white p-8 lg:col-span-6 dark:border-white/10 dark:bg-[#0a121e]"
          >
            <h2 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white">
              Contact &amp; Research Collaboration
            </h2>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
              Interested in piloting EvacuAI or integrating building floor plans? Send a message.
            </p>

            {contactSubmitted ? (
              <div className="mt-6 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-5 text-sm text-emerald-800 dark:text-emerald-200">
                <div className="flex items-center gap-2 font-bold">
                  <CheckCircle2 className="h-5 w-5 text-brand-emerald" />
                  Message recorded (prototype demo form)
                </div>
                <p className="mt-1 text-xs opacity-90">
                  Thank you, {contactForm.name}. In this local prototype, form submissions are not
                  sent to an external mail server.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setContactSubmitted(false);
                    setContactForm({ name: '', email: '', org: '', message: '' });
                  }}
                  className="mt-3 text-xs font-semibold underline"
                >
                  Send another inquiry
                </button>
              </div>
            ) : (
              <form onSubmit={handleContactSubmit} className="mt-5 space-y-3">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <input
                    required
                    type="text"
                    placeholder="Full Name"
                    value={contactForm.name}
                    onChange={(e) => setContactForm((p) => ({ ...p, name: e.target.value }))}
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-brand-emerald dark:border-white/15 dark:bg-[#0f1a2b] dark:text-white"
                  />
                  <input
                    required
                    type="email"
                    placeholder="Email Address"
                    value={contactForm.email}
                    onChange={(e) => setContactForm((p) => ({ ...p, email: e.target.value }))}
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-brand-emerald dark:border-white/15 dark:bg-[#0f1a2b] dark:text-white"
                  />
                </div>
                <input
                  type="text"
                  placeholder="University / Organization (Optional)"
                  value={contactForm.org}
                  onChange={(e) => setContactForm((p) => ({ ...p, org: e.target.value }))}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-brand-emerald dark:border-white/15 dark:bg-[#0f1a2b] dark:text-white"
                />
                <textarea
                  rows={3}
                  placeholder="Tell us about your building or research project..."
                  value={contactForm.message}
                  onChange={(e) => setContactForm((p) => ({ ...p, message: e.target.value }))}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-brand-emerald dark:border-white/15 dark:bg-[#0f1a2b] dark:text-white"
                />
                <button type="submit" className="btn-emerald w-full py-3 text-sm sm:w-auto">
                  <Send className="h-4 w-4" /> Send Message
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

