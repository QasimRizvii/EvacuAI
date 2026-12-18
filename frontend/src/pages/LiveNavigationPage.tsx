import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Accessibility,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Box,
  CornerUpLeft,
  CornerUpRight,
  Flame,
  Layers,
  Map as MapIcon,
  Pause,
  Play,
  ShieldCheck,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useEvacu } from '../context/EvacuContext';
import { BuildingScene3D } from '../components/three/BuildingScene3D';
import { FloorPlan2D } from '../components/three/FloorPlan2D';
import { ExplodedMiniMap } from '../components/three/ExplodedMiniMap';
import type { NavigationInstruction } from '../types/evacuation';

function StepIcon({ icon }: { icon: NavigationInstruction['icon'] }) {
  switch (icon) {
    case 'left':
      return <CornerUpLeft className="h-6 w-6" />;
    case 'right':
      return <CornerUpRight className="h-6 w-6" />;
    case 'stairs':
      return <Layers className="h-6 w-6" />;
    case 'exit':
    case 'shield':
      return <ShieldCheck className="h-6 w-6" />;
    default:
      return <ArrowUp className="h-6 w-6" />;
  }
}

export function LiveNavigationPage() {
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
    activeHazards,
    routes,
    recommendedRoute,
    displayedRoute,
    accessibilityMode,
    setAccessibilityMode,
    applyScenario,
    getNodeById,
  } = useEvacu();

  const [stepIdx, setStepIdx] = useState(0);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [autoWalk, setAutoWalk] = useState(false);

  const instructions = displayedRoute?.instructions ?? [];
  const currentStep = instructions[Math.min(stepIdx, Math.max(0, instructions.length - 1))];
  const primaryFire = activeHazards.find((h) => h.type === 'fire') ?? activeHazards[0];

  // Clamp step index when route recalculates
  useEffect(() => {
    setStepIdx((prev) => Math.min(prev, Math.max(0, instructions.length - 1)));
  }, [displayedRoute?.id, instructions.length]);

  // Sync active floor to current step
  useEffect(() => {
    if (currentStep?.floorCode) {
      setActiveFloor(currentStep.floorCode);
    }
  }, [currentStep?.floorCode, setActiveFloor]);

  const speak = useCallback(
    (text: string) => {
      if (!voiceEnabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(text);
        utter.rate = 1.02;
        utter.pitch = 1.0;
        window.speechSynthesis.speak(utter);
      } catch {
        // Ignore synthesis unavailability
      }
    },
    [voiceEnabled]
  );

  // Auto-advance step walkthrough
  useEffect(() => {
    if (!autoWalk || instructions.length === 0) return;
    const t = window.setInterval(() => {
      setStepIdx((prev) => {
        if (prev >= instructions.length - 1) {
          setAutoWalk(false);
          return prev;
        }
        const next = prev + 1;
        speak(`${instructions[next].title}. ${instructions[next].detail}`);
        return next;
      });
    }, 3200);
    return () => window.clearInterval(t);
  }, [autoWalk, instructions, speak]);

  const progressStage =
    instructions.length === 0
      ? 1
      : stepIdx >= instructions.length - 1
        ? 3
        : stepIdx > 0
          ? 2
          : 1;

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">
      {/* Header matching Reference 2 Live Navigation */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-white/10 dark:bg-[#0a121e]">
        <div className="flex items-center gap-3">
          <Link
            to="/demo"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 hover:border-brand-emerald dark:border-white/15 dark:bg-white/5 dark:text-white"
            aria-label="Back to 3D Building Demo"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-display text-xl font-extrabold text-slate-900 dark:text-white sm:text-2xl">
                Live Navigation
              </h1>
              <span className="badge-simulated">Simulated Guidance</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Follow the interactive 3D route to reach the nearest safe exit.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={startNodeId}
            onChange={(e) => {
              setStartNodeId(e.target.value);
              setStepIdx(0);
              const n = getNodeById(e.target.value);
              if (n) setActiveFloor(n.floorCode);
            }}
            aria-label="Current occupant room"
            className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-900 dark:border-white/15 dark:bg-[#0f1a2b] dark:text-white"
          >
            {building.nodes
              .filter((n) => !n.isExit)
              .map((n) => (
                <option key={n.id} value={n.id}>
                  From: [{n.floorCode}] {n.name}
                </option>
              ))}
          </select>

          <button
            type="button"
            onClick={() => setAccessibilityMode(!accessibilityMode)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold ${
              accessibilityMode
                ? 'border-cyan-400 bg-cyan-500/15 text-cyan-600 dark:text-cyan-300'
                : 'border-slate-200 text-slate-700 dark:border-white/15 dark:text-slate-300'
            }`}
          >
            <Accessibility className="h-3.5 w-3.5" />
            {accessibilityMode ? 'Accessible' : 'Standard'}
          </button>

          <button
            type="button"
            onClick={() => setVoiceEnabled((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold ${
              voiceEnabled
                ? 'border-brand-emerald bg-emerald-500/15 text-brand-emeraldDark dark:text-brand-emerald'
                : 'border-slate-200 text-slate-500 dark:border-white/15 dark:text-slate-400'
            }`}
          >
            {voiceEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
            Voice {voiceEnabled ? 'ON' : 'OFF'}
          </button>

          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-white/15 dark:bg-white/5">
            <button
              type="button"
              onClick={() => setViewMode('3d')}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                viewMode === '3d' ? 'bg-brand-emerald text-slate-950' : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Box className="inline h-3.5 w-3.5 mr-1" />3D
            </button>
            <button
              type="button"
              onClick={() => setViewMode('2d')}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                viewMode === '2d' ? 'bg-brand-emerald text-slate-950' : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <MapIcon className="inline h-3.5 w-3.5 mr-1" />2D
            </button>
          </div>
        </div>
      </div>

      {/* Main Split: Guidance Panel + Live 3D/2D Viewport */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left Guidance Card (Matching Ref 2!) */}
        <div className="flex flex-col gap-4 lg:col-span-4">
          {/* Emergency Warning */}
          {primaryFire && (
            <div className="rounded-2xl border border-red-500/45 bg-red-950/90 p-3.5 text-white shadow-fire-glow">
              <div className="flex items-start gap-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-red-500/25 text-red-300">
                  {primaryFire.type === 'fire' ? (
                    <Flame className="h-4 w-4" />
                  ) : (
                    <AlertTriangle className="h-4 w-4" />
                  )}
                </span>
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-red-300">
                    {primaryFire.type.replace('_', ' ')} Detected (Simulated)
                  </div>
                  <div className="text-sm font-semibold text-white">
                    {primaryFire.nodeName} · Floor {primaryFire.floorCode}
                  </div>
                  <div className="mt-0.5 text-[11px] text-red-200/85">
                    Route automatically avoids this zone. Elevators disabled.
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Hero Next-Turn Card */}
          <div className="rounded-3xl border border-emerald-500/45 bg-[#061814] p-5 text-white shadow-emerald-glow">
            {currentStep ? (
              <>
                <div className="flex items-center gap-4">
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-brand-emerald text-slate-950 shadow-emerald-glow">
                    <StepIcon icon={currentStep.icon} />
                  </div>
                  <div className="min-w-0">
                    <div className="font-mono text-3xl font-extrabold text-brand-emerald">
                      {currentStep.distanceMeters > 0 ? `${currentStep.distanceMeters} m` : 'START'}
                    </div>
                    <div className="text-base font-bold text-white">{currentStep.title}</div>
                  </div>
                </div>
                <p className="mt-3 text-xs leading-relaxed text-emerald-100/80">
                  {currentStep.detail}
                </p>

                {/* Playback controls */}
                <div className="mt-4 flex items-center gap-2">
                  <button
                    type="button"
                    disabled={stepIdx === 0}
                    onClick={() => setStepIdx((p) => Math.max(0, p - 1))}
                    className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-white disabled:opacity-35"
                    aria-label="Previous step"
                  >
                    <SkipBack className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const next = !autoWalk;
                      setAutoWalk(next);
                      if (next && currentStep) speak(`${currentStep.title}. ${currentStep.detail}`);
                    }}
                    className="btn-emerald flex-1 py-2 text-xs"
                  >
                    {autoWalk ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                    {autoWalk ? 'Pause Walk' : 'Auto Walk + Voice'}
                  </button>
                  <button
                    type="button"
                    disabled={stepIdx >= instructions.length - 1}
                    onClick={() => {
                      const next = Math.min(instructions.length - 1, stepIdx + 1);
                      setStepIdx(next);
                      if (instructions[next]) {
                        speak(`${instructions[next].title}. ${instructions[next].detail}`);
                      }
                    }}
                    className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-white disabled:opacity-35"
                    aria-label="Next step"
                  >
                    <SkipForward className="h-4 w-4" />
                  </button>
                </div>
              </>
            ) : (
              <div className="text-sm text-amber-300">
                No safe exit route available from this room under current hazards. Stay in a smoke-free refuge and call emergency services.
              </div>
            )}
          </div>

          {/* Route Summary Metrics */}
          {recommendedRoute && (
            <div className="grid grid-cols-3 gap-2 rounded-2xl border border-slate-200 bg-white p-3 text-center dark:border-white/10 dark:bg-[#0a121e]">
              <div>
                <div className="font-mono text-lg font-extrabold text-brand-emeraldDark dark:text-brand-emerald">
                  {recommendedRoute.distance}m
                </div>
                <div className="text-[10px] uppercase tracking-wider text-slate-500">Total Dist</div>
              </div>
              <div>
                <div className="font-mono text-lg font-extrabold text-slate-900 dark:text-white">
                  {recommendedRoute.estimatedTimeSec}s
                </div>
                <div className="text-[10px] uppercase tracking-wider text-slate-500">Est. Time</div>
              </div>
              <div>
                <div className="font-mono text-lg font-extrabold text-slate-900 dark:text-white">
                  {recommendedRoute.floorTransitions}
                </div>
                <div className="text-[10px] uppercase tracking-wider text-slate-500">Floors</div>
              </div>
            </div>
          )}

          {/* Turn-by-turn list */}
          <div className="max-h-[290px] space-y-1.5 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-3 dark:border-white/10 dark:bg-[#0a121e]">
            <div className="mb-1 flex items-center justify-between px-1">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Turn-by-Turn Steps
              </span>
              <Link to="/routes" className="text-[11px] font-semibold text-brand-emeraldDark hover:underline dark:text-brand-emerald">
                Compare Alternatives
              </Link>
            </div>
            {instructions.map((step, i) => (
              <button
                key={step.stepNumber}
                type="button"
                onClick={() => {
                  setStepIdx(i);
                  speak(`${step.title}. ${step.detail}`);
                }}
                className={`flex w-full items-center gap-3 rounded-xl border p-2.5 text-left transition ${
                  i === stepIdx
                    ? 'border-brand-emerald bg-emerald-500/15'
                    : i < stepIdx
                      ? 'border-slate-200/70 bg-slate-50/50 opacity-65 dark:border-white/5 dark:bg-white/[0.02]'
                      : 'border-slate-200 hover:bg-slate-50 dark:border-white/10 dark:hover:bg-white/5'
                }`}
              >
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-bold ${
                    i === stepIdx
                      ? 'bg-brand-emerald text-slate-950'
                      : 'bg-slate-200 text-slate-700 dark:bg-white/10 dark:text-slate-200'
                  }`}
                >
                  {step.stepNumber}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-bold text-slate-900 dark:text-white">
                    {step.title}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    Floor {step.floorCode} {step.distanceMeters > 0 ? `· ${step.distanceMeters} m` : ''}
                  </div>
                </div>
                <ArrowRight className="h-3.5 w-3.5 shrink-0 opacity-40" />
              </button>
            ))}
          </div>
        </div>

        {/* Right Interactive 3D / 2D Map */}
        <div className="lg:col-span-8">
          <div className="relative rounded-3xl border border-slate-200 bg-[#060d18] p-2 shadow-xl dark:border-white/15">
            {viewMode === '3d' ? (
              <BuildingScene3D
                building={building}
                activeFloor={activeFloor}
                visibleFloors={visibleFloors}
                hazards={hazards}
                routes={routes}
                displayedRoute={displayedRoute}
                startNodeId={currentStep?.toNodeId ?? startNodeId}
                heightClassName="h-[520px] sm:h-[580px]"
                cameraPreset="nav"
                showLabels
              />
            ) : (
              <FloorPlan2D
                building={building}
                floorCode={activeFloor}
                hazards={hazards}
                routes={routes}
                displayedRoute={displayedRoute}
                startNodeId={currentStep?.toNodeId ?? startNodeId}
                heightClassName="h-[520px] sm:h-[580px]"
              />
            )}

            {/* Exploded mini 3D floor stack in top-right (Ref 2!) */}
            <div className="absolute right-4 top-4 hidden sm:block">
              <ExplodedMiniMap
                floors={building.floors}
                activeFloor={activeFloor}
                hazards={hazards}
                onSelectFloor={setActiveFloor}
              />
            </div>

            {/* Dynamic recalculation test trigger */}
            <div className="absolute bottom-4 left-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => applyScenario('blocked-stair')}
                className="rounded-xl border border-amber-400/50 bg-[#1a1306]/85 px-3 py-1.5 text-[11px] font-semibold text-amber-200 backdrop-blur-md hover:bg-amber-500/20"
              >
                Test Recalculation: Block North Stair
              </button>
              <button
                type="button"
                onClick={() => applyScenario('lab-fire')}
                className="rounded-xl border border-red-400/50 bg-[#1f090b]/85 px-3 py-1.5 text-[11px] font-semibold text-red-200 backdrop-blur-md hover:bg-red-500/20"
              >
                Reset Lab Fire
              </button>
            </div>
          </div>

          {/* Bottom 4-Stage Progress Stepper (Ref 2!) */}
          <div className="mt-4 rounded-2xl border border-slate-200 bg-white px-6 py-4 dark:border-white/10 dark:bg-[#0a121e]">
            <div className="flex items-center justify-between gap-2">
              {['Fire Detected', 'Route Calculated', 'Navigating', 'Reach Exit'].map((label, idx) => {
                const done = idx < progressStage;
                const active = idx === progressStage;
                return (
                  <div key={label} className="flex flex-1 items-center">
                    <div className="flex flex-col items-center gap-1.5">
                      <span
                        className={`flex h-4 w-4 items-center justify-center rounded-full transition-all ${
                          done
                            ? 'bg-brand-emerald'
                            : active
                              ? 'bg-brand-emerald ring-4 ring-brand-emerald/25'
                              : 'bg-slate-300 dark:bg-white/15'
                        }`}
                      />
                      <span
                        className={`whitespace-nowrap text-[11px] font-semibold ${
                          done || active
                            ? 'text-slate-900 dark:text-white'
                            : 'text-slate-400 dark:text-slate-500'
                        }`}
                      >
                        {label}
                      </span>
                    </div>
                    {idx < 3 && (
                      <div
                        className={`mx-2 mb-5 h-0.5 flex-1 rounded-full ${
                          idx < progressStage ? 'bg-brand-emerald' : 'bg-slate-200 dark:bg-white/10'
                        }`}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

