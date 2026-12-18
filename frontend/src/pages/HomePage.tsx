import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  ArrowUp,
  Box,
  Building2,
  Check,
  CheckCircle2,
  Clock,
  CornerUpRight,
  Flame,
  Footprints,
  Layers,
  MapPin,
  Maximize2,
  Play,
  Route,
  Send,
  Shield,
  ShieldCheck,
  Users,
  Volume2,
  Wind,
  XCircle,
  Zap,
} from 'lucide-react';
import { useEvacu } from '../context/EvacuContext';
import { BuildingScene3D } from '../components/three/BuildingScene3D';
import { FloorPlan2D } from '../components/three/FloorPlan2D';
import type { FloorCode } from '../types/evacuation';

const FEATURES = [
  {
    icon: Flame,
    title: 'Real-Time Fire Alerts',
    desc: 'Instantly detects fire and smoke from sensors.',
    tint: 'bg-rose-100 text-rose-500 dark:bg-rose-500/15 dark:text-rose-400',
  },
  {
    icon: Route,
    title: 'AI Optimized Routes',
    desc: 'Finds the safest and fastest route avoiding hazards.',
    tint: 'bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-brand-emerald',
  },
  {
    icon: Box,
    title: '3D Building Visualization',
    desc: 'Explore realistic 3D models and navigate easily.',
    tint: 'bg-blue-100 text-blue-600 dark:bg-blue-500/15 dark:text-sky-400',
  },
  {
    icon: Layers,
    title: 'Multi-Floor Navigation',
    desc: 'Automatically guides you across floors using stairs.',
    tint: 'bg-violet-100 text-violet-600 dark:bg-violet-500/15 dark:text-violet-400',
  },
  {
    icon: Volume2,
    title: 'Voice & Visual Guidance',
    desc: 'Step-by-step directions with voice and arrows.',
    tint: 'bg-amber-100 text-amber-500 dark:bg-amber-500/15 dark:text-amber-400',
  },
  {
    icon: Building2,
    title: 'Works in Any Building',
    desc: 'Schools, offices, malls, hospitals and more.',
    tint: 'bg-pink-100 text-rose-500 dark:bg-pink-500/15 dark:text-pink-400',
  },
];

const SHORT_FLOOR_CODES: FloorCode[] = ['3F', '2F', '1F', 'G', 'B1'];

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
    selectedRouteId,
    setSelectedRouteId,
    startNodeId,
    inspectedNodeId,
    setInspectedNodeId,
    setWatchDemoOpen,
  } = useEvacu();

  const [contactForm, setContactForm] = useState({ name: '', email: '', org: '', message: '' });
  const [contactSubmitted, setContactSubmitted] = useState(false);

  const primaryFire = activeHazards.find((h) => h.type === 'fire') ?? activeHazards[0];

  // Build concise 5-step evacuation timeline matching the right white card in screenshot
  const timelineSteps = (() => {
    const instr = recommendedRoute?.instructions ?? [];
    if (instr.length >= 2) {
      return [
        {
          icon: MapPin,
          title: 'Current Location',
          sub: `${recommendedRoute?.nodes[0]?.shortLabel ?? 'Room 2A'} (${recommendedRoute?.nodes[0]?.floorCode ?? '2F'})`,
          dot: 'text-emerald-600 bg-emerald-100',
        },
        ...instr.slice(1, 4).map((st) => ({
          icon:
            st.action === 'stairs_down' || st.action === 'stairs_up'
              ? Footprints
              : st.action === 'exit'
                ? ShieldCheck
                : ArrowUp,
          title:
            st.action === 'stairs_down'
              ? 'Take Stairs (Down)'
              : st.action === 'stairs_up'
                ? 'Take Stairs (Up)'
                : st.title.replace(/^Move straight to /, 'Go to ').replace(/^Turn (left|right) toward /, 'Turn $1 · '),
          sub:
            st.distanceMeters > 0
              ? `${st.distanceMeters} meters · ${st.floorCode}`
              : `to ${st.floorCode}`,
          dot: 'text-emerald-600 bg-emerald-100',
        })),
        {
          icon: ShieldCheck,
          title: 'Reach Safe Exit',
          sub: recommendedRoute?.exitNode?.name ?? 'Main Exit (Ground Floor)',
          dot: 'text-emerald-700 bg-emerald-100',
        },
      ];
    }
    return [
      { icon: MapPin, title: 'Current Location', sub: 'Conference Room 2A (2F)', dot: 'text-emerald-600 bg-emerald-100' },
      { icon: ArrowUp, title: 'Go to Corridor', sub: '8 meters', dot: 'text-emerald-600 bg-emerald-100' },
      { icon: Footprints, title: 'Take Stairs (Down)', sub: 'to 1st Floor', dot: 'text-emerald-600 bg-emerald-100' },
      { icon: ArrowUp, title: 'Follow Exit Signs', sub: '18 meters', dot: 'text-emerald-600 bg-emerald-100' },
      { icon: ShieldCheck, title: 'Reach Safe Exit', sub: 'Main Exit (Ground Floor)', dot: 'text-emerald-700 bg-emerald-100' },
    ];
  })();

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactForm.name.trim() || !contactForm.email.trim()) return;
    setContactSubmitted(true);
  };

  return (
    <div className="min-h-screen bg-[#f4f7fb] dark:bg-[#050911]">
      {/* ================================================================= */}
      {/* FULL-BLEED CINEMATIC HERO — Exact Layout of Attached Screenshot   */}
      {/* ================================================================= */}
      <section className="relative overflow-hidden bg-[#060c16] text-white">
        {/* Live Full-Bleed 3D Multi-Floor Building Canvas */}
        <div className="absolute inset-0">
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
            heightClassName="h-full min-h-[600px]"
            cameraPreset="iso"
            forceDark
          />
        </div>

        {/* Soft directional vignettes so left typography and right cards stay razor-sharp */}
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#050a14]/95 via-[#050a14]/55 to-[#050a14]/20"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#050a14]/85 to-transparent"
          aria-hidden="true"
        />

        {/* Hero Foreground Grid */}
        <div className="relative z-10 mx-auto grid min-h-[590px] max-w-[1440px] grid-cols-1 items-center gap-6 px-4 py-10 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-8">
          {/* LEFT: Eyebrow + 3-line Headline + Sub + Buttons + 4-Metric Bar */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="pointer-events-auto lg:col-span-5"
          >
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#0a1322]/80 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-200 backdrop-blur-md">
                <Flame className="h-3.5 w-3.5 text-orange-400" />
                AI-Powered Fire Evacuation System
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-950/70 px-2.5 py-1 text-[11px] font-semibold text-brand-emerald backdrop-blur-md">
                <span className="h-2 w-2 rounded-full bg-brand-emerald animate-pulse" />
                Live
              </span>
            </div>

            <h1 className="font-display text-4xl font-extrabold leading-[1.06] tracking-tight text-white sm:text-5xl xl:text-[3.5rem]">
              Smart Evacuation.
              <span className="block">Safer People.</span>
              <span className="block text-brand-emerald">Smarter Buildings.</span>
            </h1>

            <p className="mt-4 max-w-md text-[15px] leading-relaxed text-slate-200/90">
              EvacuAI uses real-time fire detection, AI and interactive 3D building maps to guide
              you through the safest and fastest evacuation route.
            </p>

            {/* Buttons */}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                to="/demo"
                className="btn-emerald px-6 py-3 text-sm shadow-emerald-glow"
              >
                <span>Explore 3D Demo</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <button
                type="button"
                onClick={() => setWatchDemoOpen(true)}
                className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-[#0b1322]/60 px-6 py-3 text-sm font-semibold text-white backdrop-blur-md transition hover:bg-white/15"
              >
                <span className="flex h-5 w-5 items-center justify-center rounded-full border border-white/50">
                  <Play className="h-2.5 w-2.5 fill-white" />
                </span>
                Watch Video
              </button>
            </div>

            {/* Translucent Dark 4-Stat Strip */}
            <div className="mt-8 grid max-w-xl grid-cols-2 gap-4 rounded-2xl border border-white/15 bg-[#0a1322]/75 px-4 py-3.5 backdrop-blur-xl sm:grid-cols-4">
              <div className="flex items-center gap-2.5">
                <Shield className="h-6 w-6 shrink-0 text-brand-emerald" />
                <div className="leading-tight">
                  <div className="font-mono text-sm font-extrabold text-white">99.8%</div>
                  <div className="text-[10.5px] text-slate-300">Route Accuracy</div>
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <Zap className="h-6 w-6 shrink-0 text-sky-400" />
                <div className="leading-tight">
                  <div className="font-mono text-sm font-extrabold text-white">&lt; 2s</div>
                  <div className="text-[10.5px] text-slate-300">Real-time Response</div>
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <Layers className="h-6 w-6 shrink-0 text-sky-300" />
                <div className="leading-tight">
                  <div className="text-xs font-extrabold text-white">Multi-Floor</div>
                  <div className="text-[10.5px] text-slate-300">3D Navigation</div>
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <Users className="h-6 w-6 shrink-0 text-slate-200" />
                <div className="leading-tight">
                  <div className="text-xs font-extrabold text-white">Safer</div>
                  <div className="text-[10.5px] text-slate-300">Buildings &amp; People</div>
                </div>
              </div>
            </div>
          </motion.div>

          {/* CENTER: Full-Name Floor Selector + Floating Fire Detected Callout */}
          <div className="pointer-events-none relative flex min-h-[260px] flex-col items-start justify-center lg:col-span-4 lg:min-h-[470px]">
            {/* Vertical full-name floor list matching screenshot */}
            <div
              className="pointer-events-auto rounded-2xl border border-white/15 bg-[#0a1322]/75 p-1.5 backdrop-blur-xl shadow-glass"
              role="tablist"
              aria-label="Floor selector"
            >
              {[...building.floors].reverse().map((f) => {
                const isActive = f.code === activeFloor;
                const hasFire = activeHazards.some(
                  (h) => h.floorCode === f.code && h.type === 'fire'
                );
                return (
                  <button
                    key={f.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveFloor(f.code)}
                    className={`flex w-28 items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-semibold transition ${
                      isActive
                        ? 'border border-brand-emerald bg-brand-emerald/25 text-brand-emerald shadow-emerald-glow'
                        : 'border border-transparent text-slate-200 hover:bg-white/10'
                    }`}
                  >
                    <span className="truncate">{f.name}</span>
                    {hasFire && <span className="h-2 w-2 rounded-full bg-red-500" />}
                  </button>
                );
              })}
            </div>

            {/* Floating Fire Detected Callout over 3D building */}
            {primaryFire && (
              <div className="pointer-events-auto mt-4 self-end rounded-2xl border border-red-400/55 bg-[#2a0f12]/80 px-3.5 py-2.5 text-white shadow-fire-glow backdrop-blur-xl lg:absolute lg:right-0 lg:top-16 lg:mt-0">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-red-500/25 text-red-400">
                    <Flame className="h-4 w-4" />
                  </span>
                  <div>
                    <div className="text-xs font-bold text-red-100">
                      {primaryFire.type === 'fire' ? 'Fire Detected' : 'Hazard Alert'}
                    </div>
                    <div className="text-[11px] text-red-200/90">
                      {primaryFire.floorCode} - {primaryFire.nodeName}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* RIGHT: Stacked White Cards (Live Alerts + Evacuation Route) */}
          <motion.div
            initial={{ opacity: 0, x: 18 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.55, delay: 0.08 }}
            className="pointer-events-auto flex flex-col gap-3.5 lg:col-span-3"
          >
            {/* WHITE CARD 1: Live Alerts */}
            <div className="rounded-2xl border border-slate-200/80 bg-white/95 p-4 text-slate-900 shadow-2xl backdrop-blur-xl dark:border-white/15 dark:bg-[#0d1626]/92 dark:text-white">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <h2 className="font-display text-sm font-extrabold">Live Alerts</h2>
                  <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-red-500 px-1.5 text-[11px] font-bold text-white">
                    {activeHazards.length}
                  </span>
                </div>
                <Link
                  to="/dashboard"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-brand-emeraldDark dark:text-slate-300"
                >
                  View All <ArrowRight className="h-3 w-3" />
                </Link>
              </div>

              <div className="mt-3 space-y-2.5">
                {activeHazards.length === 0 ? (
                  <div className="flex items-center gap-2 rounded-xl bg-emerald-50 p-2.5 text-xs font-medium text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                    <CheckCircle2 className="h-4 w-4" />
                    All simulated zones clear
                  </div>
                ) : (
                  activeHazards.slice(0, 3).map((h, i) => {
                    const isFire = h.type === 'fire';
                    const isSmoke = h.type === 'smoke';
                    return (
                      <div
                        key={h.id}
                        className="flex items-start justify-between gap-2 text-xs"
                      >
                        <div className="flex items-start gap-2.5 min-w-0">
                          <span
                            className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                              isFire
                                ? 'bg-red-100 text-red-500'
                                : isSmoke
                                  ? 'bg-slate-100 text-slate-600'
                                  : 'bg-amber-100 text-amber-600'
                            }`}
                          >
                            {isFire ? (
                              <Flame className="h-3.5 w-3.5" />
                            ) : isSmoke ? (
                              <Wind className="h-3.5 w-3.5" />
                            ) : (
                              <AlertTriangle className="h-3.5 w-3.5" />
                            )}
                          </span>
                          <div className="min-w-0">
                            <div className="truncate font-bold text-slate-900 dark:text-white">
                              {isFire
                                ? 'Fire Detected'
                                : isSmoke
                                  ? 'High Smoke Level'
                                  : h.type === 'blocked_staircase'
                                    ? 'Staircase Blocked'
                                    : 'Hazard Active'}
                            </div>
                            <div className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                              {h.floorCode} · {h.nodeName}
                            </div>
                          </div>
                        </div>
                        <span className="shrink-0 text-[10px] text-slate-400">
                          {i === 0 ? 'Now' : `${i + 1}m ago`}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* WHITE CARD 2: Evacuation Route */}
            <div className="rounded-2xl border border-slate-200/80 bg-white/95 p-4 text-slate-900 shadow-2xl backdrop-blur-xl dark:border-white/15 dark:bg-[#0d1626]/92 dark:text-white">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Footprints className="h-4 w-4 text-brand-emeraldDark dark:text-brand-emerald" />
                  <h2 className="font-display text-sm font-extrabold">Evacuation Route</h2>
                </div>
                <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10.5px] font-bold text-emerald-700 dark:bg-emerald-500/20 dark:text-brand-emerald">
                  {recommendedRoute?.safetyStatus === 'safe' ? 'Safe Route' : 'Recalculated'}
                </span>
              </div>

              <div className="relative mt-3 space-y-2.5 pl-1">
                <span
                  className="pointer-events-none absolute bottom-3 left-[17px] top-3 w-px bg-emerald-200 dark:bg-emerald-500/30"
                  aria-hidden="true"
                />
                {timelineSteps.map((st, idx) => {
                  const Icon = st.icon;
                  return (
                    <div key={`${st.title}-${idx}`} className="relative flex items-start gap-2.5">
                      <span
                        className={`relative z-10 flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${st.dot} dark:bg-emerald-500/20 dark:text-brand-emerald`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                      </span>
                      <div className="min-w-0 leading-tight">
                        <div className="truncate text-xs font-bold text-slate-900 dark:text-white">
                          {st.title}
                        </div>
                        <div className="truncate text-[10.5px] text-slate-500 dark:text-slate-400">
                          {st.sub}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-3.5 grid grid-cols-2 gap-3 border-t border-slate-200 pt-3 dark:border-white/10">
                <div>
                  <div className="text-[10.5px] font-medium text-slate-500 dark:text-slate-400">
                    Estimated Time
                  </div>
                  <div className="font-display text-base font-extrabold text-slate-950 dark:text-white">
                    {recommendedRoute ? `${recommendedRoute.estimatedTimeSec} seconds` : '36 seconds'}
                  </div>
                </div>
                <div className="border-l border-slate-200 pl-3 dark:border-white/10">
                  <div className="text-[10.5px] font-medium text-slate-500 dark:text-slate-400">
                    Distance
                  </div>
                  <div className="font-display text-base font-extrabold text-slate-950 dark:text-white">
                    {recommendedRoute ? `${recommendedRoute.distance} meters` : '42 meters'}
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Tiny subtle interaction caption */}
        <div className="pointer-events-none absolute bottom-2 left-1/2 hidden -translate-x-1/2 rounded-full border border-white/10 bg-black/40 px-3 py-0.5 text-[10px] text-slate-300 backdrop-blur-md lg:block">
          Interactive 3D Model — drag to orbit, scroll to zoom, click floors or rooms · Simulated sensor data
        </div>
      </section>

      {/* ================================================================= */}
      {/* 6-FEATURE STRIP (Exact clean white horizontal row in screenshot!) */}
      {/* ================================================================= */}
      <section
        id="features"
        className="border-b border-slate-200/80 bg-white dark:border-white/10 dark:bg-[#070d18]"
      >
        <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-5 px-4 py-8 sm:grid-cols-2 sm:px-6 lg:grid-cols-3 lg:px-8 xl:grid-cols-6">
          {FEATURES.map((f) => {
            const Icon = f.icon;
            return (
              <div key={f.title} className="flex items-start gap-3">
                <span
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${f.tint}`}
                >
                  <Icon className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <h3 className="text-[13.5px] font-bold leading-snug text-slate-900 dark:text-white">
                    {f.title}
                  </h3>
                  <p className="mt-1 text-[11.5px] leading-relaxed text-slate-500 dark:text-slate-400">
                    {f.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ================================================================= */}
      {/* EXACT 3-CARD BOTTOM SHOWCASE ROW                                  */}
      {/* 1. 3D Building Overview | 2. Multiple Route Options | 3. Live Nav */}
      {/* ================================================================= */}
      <section className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          {/* CARD 1: 3D Building Overview */}
          <div className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#0a121e]">
            <h3 className="font-display text-lg font-extrabold text-slate-900 dark:text-white">
              3D Building Overview
            </h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Explore floors, rooms and live fire conditions.
            </p>

            <div className="relative mt-4 h-[230px] overflow-hidden rounded-2xl bg-[#07101c]">
              <img
                src="/assets/overview-3d.jpg"
                alt="Interactive 3D cutaway building with fire alert and glowing green evacuation route"
                className="h-full w-full object-cover"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />

              {/* Right vertical compact floor buttons (4F/3F/2F/1F/GF/B1) */}
              <div className="absolute right-2.5 top-1/2 flex -translate-y-1/2 flex-col gap-1 rounded-xl border border-white/15 bg-black/60 p-1 backdrop-blur-md">
                {SHORT_FLOOR_CODES.map((code) => {
                  const isActive = activeFloor === code;
                  return (
                    <button
                      key={code}
                      type="button"
                      onClick={() => setActiveFloor(code)}
                      className={`h-7 w-9 rounded-lg font-mono text-[11px] font-bold transition ${
                        isActive
                          ? 'bg-brand-emerald text-slate-950 shadow-emerald-glow'
                          : 'text-white/85 hover:bg-white/15'
                      }`}
                    >
                      {code === 'G' ? 'GF' : code}
                    </button>
                  );
                })}
              </div>

              {/* Bottom-left View 3D Model pill */}
              <Link
                to="/demo"
                className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-black/65 px-4 py-1.5 text-xs font-semibold text-white backdrop-blur-md transition hover:bg-brand-emerald hover:text-slate-950"
              >
                View 3D Model <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          {/* CARD 2: Multiple Route Options */}
          <div className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#0a121e]">
            <h3 className="font-display text-lg font-extrabold text-slate-900 dark:text-white">
              Multiple Route Options
            </h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              AI suggests the best route based on real-time conditions.
            </p>

            <div className="mt-4 grid h-[230px] grid-cols-12 gap-3">
              {/* Mini real interactive 2D route map */}
              <div className="col-span-7 overflow-hidden rounded-2xl">
                <FloorPlan2D
                  building={building}
                  floorCode={activeFloor}
                  hazards={hazards}
                  routes={routes}
                  displayedRoute={displayedRoute}
                  showAllRoutes
                  startNodeId={startNodeId}
                  heightClassName="h-[230px]"
                />
              </div>

              {/* 4 Stacked Crisp Route Option Buttons */}
              <div className="col-span-5 flex flex-col justify-between gap-1.5">
                {routes.slice(0, 4).map((r) => {
                  const isSel = (displayedRoute?.id ?? selectedRouteId) === r.id;
                  const meta = {
                    recommended: { icon: Check, color: 'bg-brand-emerald text-slate-950' },
                    alternative: { icon: Check, color: 'bg-sky-500 text-white' },
                    longer: { icon: Clock, color: 'bg-amber-400 text-slate-950' },
                    blocked: { icon: XCircle, color: 'bg-red-500 text-white' },
                  }[r.category];
                  const Icon = meta.icon;
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => setSelectedRouteId(r.id)}
                      className={`flex items-center gap-2 rounded-xl border px-2.5 py-2 text-left transition ${
                        isSel
                          ? 'border-brand-emerald bg-emerald-50 dark:bg-emerald-500/15'
                          : 'border-slate-200 bg-slate-50 hover:bg-slate-100 dark:border-white/10 dark:bg-white/[0.03]'
                      }`}
                    >
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${meta.color}`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                      </span>
                      <div className="min-w-0 leading-tight">
                        <div className="truncate text-[11.5px] font-bold text-slate-900 dark:text-white">
                          {r.label}
                        </div>
                        <div className="truncate text-[10px] text-slate-500 dark:text-slate-400">
                          {r.category === 'blocked'
                            ? 'High smoke/heat'
                            : `${r.estimatedTimeSec} sec · ${r.distance} m`}
                        </div>
                      </div>
                    </button>
                  );
                })}
                <Link
                  to="/routes"
                  className="text-center text-[10.5px] font-semibold text-brand-emeraldDark hover:underline dark:text-brand-emerald"
                >
                  Compare all routes →
                </Link>
              </div>
            </div>
          </div>

          {/* CARD 3: Live Navigation View */}
          <div className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#0a121e]">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="font-display text-lg font-extrabold text-slate-900 dark:text-white">
                  Live Navigation View
                </h3>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  See exactly where to go with clear instructions.
                </p>
              </div>
              <Link
                to="/navigate"
                aria-label="Open full-screen live navigation"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-600 transition hover:border-brand-emerald hover:text-brand-emeraldDark dark:border-white/15 dark:bg-white/5 dark:text-slate-300"
              >
                <Maximize2 className="h-4 w-4" />
              </Link>
            </div>

            <div className="relative mt-4 h-[230px] overflow-hidden rounded-2xl bg-[#07101c]">
              <img
                src="/assets/corridor-nav.jpg"
                alt="First-person corridor evacuation view with glowing green floor arrows and exit sign"
                className="h-full w-full object-cover"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-l from-black/75 via-black/20 to-black/15" />

              {/* Right floating dark instruction cards */}
              <div className="absolute right-3 top-3 flex w-[170px] flex-col gap-2">
                {(recommendedRoute?.instructions ?? []).slice(1, 4).map((step, i) => (
                  <div
                    key={step.stepNumber}
                    className="flex items-center gap-2 rounded-xl border border-white/15 bg-[#08121f]/80 px-2.5 py-1.5 text-white backdrop-blur-md"
                  >
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-brand-emerald/20 text-brand-emerald">
                      {i === 0 ? (
                        <ArrowUp className="h-3.5 w-3.5" />
                      ) : i === 1 ? (
                        <CornerUpRight className="h-3.5 w-3.5" />
                      ) : (
                        <Layers className="h-3.5 w-3.5" />
                      )}
                    </span>
                    <div className="min-w-0 leading-tight">
                      <div className="truncate text-[11px] font-bold">
                        {step.action === 'stairs_down'
                          ? 'Take Stairs Down'
                          : step.action === 'right'
                            ? 'Turn Right'
                            : 'Go Straight'}
                      </div>
                      <div className="text-[10px] text-slate-300">
                        {step.distanceMeters > 0 ? `${step.distanceMeters} meters` : `Floor ${step.floorCode}`}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Bottom 4-step glowing progress bar matching screenshot */}
              <div className="absolute inset-x-3 bottom-2.5 flex items-center justify-between text-[9.5px] font-semibold text-white/90">
                {['Fire Detected', 'Route Calculated', 'Navigating', 'Reach Exit'].map(
                  (label, idx) => (
                    <div key={label} className="flex flex-1 flex-col items-center gap-1">
                      <div className="flex w-full items-center">
                        <span
                          className={`h-0.5 flex-1 ${
                            idx === 0
                              ? 'opacity-0'
                              : idx <= 2
                                ? 'bg-brand-emerald'
                                : 'bg-white/30'
                          }`}
                        />
                        <span
                          className={`h-2.5 w-2.5 rounded-full ${
                            idx === 2
                              ? 'bg-brand-emerald ring-4 ring-brand-emerald/35'
                              : idx < 2
                                ? 'bg-white'
                                : 'border border-white/60 bg-black/50'
                          }`}
                        />
                        <span
                          className={`h-0.5 flex-1 ${
                            idx === 3
                              ? 'opacity-0'
                              : idx < 2
                                ? 'bg-brand-emerald'
                                : 'bg-white/30'
                          }`}
                        />
                      </div>
                      <span className="whitespace-nowrap drop-shadow">{label}</span>
                    </div>
                  )
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* ABOUT & CONTACT (Preserved so every navbar link scrolls smoothly) */}
      {/* ================================================================= */}
      <section
        id="about"
        className="mx-auto max-w-[1440px] px-4 pb-16 pt-6 sm:px-6 lg:px-8"
      >
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="rounded-3xl border border-slate-200/90 bg-white p-7 shadow-sm lg:col-span-6 dark:border-white/10 dark:bg-[#0a121e]">
            <span className="badge-live">About EvacuAI</span>
            <h2 className="mt-3 font-display text-2xl font-extrabold text-slate-900 dark:text-white">
              Intelligent Multi-Floor Evacuation Research Platform
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              EvacuAI combines a structured 6-level building graph, deterministic A* and Dijkstra
              hazard-aware routing, real-time 3D visualization, and voice-guided navigation so
              occupants avoid confirmed fire and smoke zones instead of blindly following static
              exit signs.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <Link to="/demo" className="btn-emerald px-5 py-2.5 text-xs">
                Launch 3D Explorer
              </Link>
              <Link to="/dashboard" className="btn-ghost-dark px-5 py-2.5 text-xs">
                Command Dashboard
              </Link>
            </div>
          </div>

          <div
            id="contact"
            className="rounded-3xl border border-slate-200/90 bg-white p-7 shadow-sm lg:col-span-6 dark:border-white/10 dark:bg-[#0a121e]"
          >
            <h2 className="font-display text-xl font-extrabold text-slate-900 dark:text-white">
              Contact &amp; Pilot Inquiries
            </h2>
            {contactSubmitted ? (
              <div className="mt-4 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-sm text-emerald-800 dark:text-emerald-200">
                <div className="flex items-center gap-2 font-bold">
                  <CheckCircle2 className="h-4 w-4 text-brand-emerald" />
                  Recorded locally (prototype form)
                </div>
                <p className="mt-1 text-xs opacity-90">
                  Thanks, {contactForm.name}. Connect an email service before deploying externally.
                </p>
              </div>
            ) : (
              <form onSubmit={handleContactSubmit} className="mt-4 space-y-2.5">
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <input
                    required
                    type="text"
                    placeholder="Full Name"
                    value={contactForm.name}
                    onChange={(e) => setContactForm((p) => ({ ...p, name: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-brand-emerald dark:border-white/15 dark:bg-[#0f1a2b] dark:text-white"
                  />
                  <input
                    required
                    type="email"
                    placeholder="Email Address"
                    value={contactForm.email}
                    onChange={(e) => setContactForm((p) => ({ ...p, email: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-brand-emerald dark:border-white/15 dark:bg-[#0f1a2b] dark:text-white"
                  />
                </div>
                <textarea
                  rows={2}
                  placeholder="Tell us about your building or research project..."
                  value={contactForm.message}
                  onChange={(e) => setContactForm((p) => ({ ...p, message: e.target.value }))}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-brand-emerald dark:border-white/15 dark:bg-[#0f1a2b] dark:text-white"
                />
                <button type="submit" className="btn-emerald px-5 py-2.5 text-xs">
                  <Send className="h-3.5 w-3.5" /> Send Message
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
