import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Cpu,
  Flame,
  Navigation2,
  Pause,
  Play,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useEvacu } from '../../context/EvacuContext';

const TOUR_STEPS = [
  {
    id: 'detect',
    badge: 'Step 1 of 4',
    title: 'Fire & Smoke Detected',
    desc: 'Simulated thermal and smoke sensors in Chemistry Lab 201 trigger a critical alert. EvacuAI flags the affected node and locks out building elevators immediately.',
    icon: Flame,
    accent: 'text-red-400 border-red-500/40 bg-red-500/10',
    scenario: 'lab-fire',
  },
  {
    id: 'analyze',
    badge: 'Step 2 of 4',
    title: 'AI Graph Engine Analyzes Hazards',
    desc: 'A* / Dijkstra pathfinding evaluates every room, corridor, stairwell, and exit—excluding confirmed fire zones and penalizing smoke and crowd congestion.',
    icon: Cpu,
    accent: 'text-cyan-400 border-cyan-500/40 bg-cyan-500/10',
    scenario: 'multi-hazard',
  },
  {
    id: 'guide',
    badge: 'Step 3 of 4',
    title: 'Occupants Receive Live Guidance',
    desc: 'Glowing emerald 3D paths, directional floor arrows, turn-by-turn cards, and Web Speech voice prompts direct occupants along the safest available route.',
    icon: Navigation2,
    accent: 'text-brand-emerald border-emerald-500/40 bg-emerald-500/10',
    scenario: 'lab-fire',
  },
  {
    id: 'exit',
    badge: 'Step 4 of 4',
    title: 'Reach a Verified Safe Exit',
    desc: 'If a corridor or stairwell becomes blocked mid-evacuation, EvacuAI recalculates alternative exits in milliseconds and guides everyone out safely.',
    icon: ShieldCheck,
    accent: 'text-purple-400 border-purple-500/40 bg-purple-500/10',
    scenario: 'corridor-smoke',
  },
];

export function WatchDemoModal() {
  const { watchDemoOpen, setWatchDemoOpen, applyScenario, recommendedRoute } = useEvacu();
  const [stepIdx, setStepIdx] = useState(0);
  const [playing, setPlaying] = useState(true);

  useEffect(() => {
    if (!watchDemoOpen || !playing) return;
    const timer = window.setInterval(() => {
      setStepIdx((prev) => (prev + 1) % TOUR_STEPS.length);
    }, 3600);
    return () => window.clearInterval(timer);
  }, [watchDemoOpen, playing]);

  if (!watchDemoOpen) return null;

  const step = TOUR_STEPS[stepIdx];
  const Icon = step.icon;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label="EvacuAI Interactive Walkthrough"
      onClick={() => setWatchDemoOpen(false)}
    >
      <div
        className="w-full max-w-2xl overflow-hidden rounded-3xl border border-white/15 bg-[#070e1b] p-6 text-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <span className="badge-simulated">Interactive Prototype Walkthrough</span>
            <h2 className="mt-2 font-display text-2xl font-bold">How EvacuAI Saves Lives</h2>
          </div>
          <button
            type="button"
            onClick={() => setWatchDemoOpen(false)}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white"
            aria-label="Close demo modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Active Step Card */}
        <div className="mt-6 rounded-2xl border border-white/10 bg-[#0b1526] p-6">
          <div className="flex items-center gap-3">
            <span className={`flex h-12 w-12 items-center justify-center rounded-2xl border ${step.accent}`}>
              <Icon className="h-6 w-6" />
            </span>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                {step.badge}
              </p>
              <h3 className="text-xl font-bold text-white">{step.title}</h3>
            </div>
          </div>
          <p className="mt-4 text-sm leading-relaxed text-slate-300">{step.desc}</p>

          {recommendedRoute && (
            <div className="mt-5 grid grid-cols-3 gap-3 rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-3 text-xs">
              <div>
                <div className="text-slate-400">Live Route Distance</div>
                <div className="mt-0.5 font-mono text-base font-bold text-brand-emerald">
                  {recommendedRoute.distance} m
                </div>
              </div>
              <div>
                <div className="text-slate-400">Estimated ETA</div>
                <div className="mt-0.5 font-mono text-base font-bold text-white">
                  {recommendedRoute.estimatedTimeSec}s
                </div>
              </div>
              <div>
                <div className="text-slate-400">Exit Target</div>
                <div className="mt-0.5 truncate text-sm font-semibold text-white">
                  {recommendedRoute.exitNode?.shortLabel ?? 'Safe Exit'}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Stepper dots */}
        <div className="mt-5 flex items-center justify-between gap-2">
          <div className="flex flex-1 gap-2">
            {TOUR_STEPS.map((s, i) => (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  setStepIdx(i);
                  applyScenario(s.scenario);
                }}
                className={`h-2 flex-1 rounded-full transition-all ${
                  i === stepIdx ? 'bg-brand-emerald shadow-emerald-glow' : 'bg-white/15 hover:bg-white/30'
                }`}
                aria-label={`Jump to step ${i + 1}`}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/10"
          >
            {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {playing ? 'Pause' : 'Resume'}
          </button>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
          <Link
            to="/navigate"
            onClick={() => setWatchDemoOpen(false)}
            className="btn-ghost-dark py-2.5 text-sm"
          >
            Try Live Navigation
          </Link>
          <Link
            to="/demo"
            onClick={() => setWatchDemoOpen(false)}
            className="btn-emerald py-2.5 text-sm"
          >
            Explore 3D Building <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}

