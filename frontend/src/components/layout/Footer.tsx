import { Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { EvacuLogo } from './EvacuLogo';

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white text-slate-600 dark:border-white/10 dark:bg-[#04070d] dark:text-slate-400">
      <div className="mx-auto max-w-[1440px] px-4 py-12 sm:px-6 lg:px-8">
        {/* Safety Disclaimer Banner */}
        <div className="mb-10 flex flex-col gap-3 rounded-2xl border border-amber-500/35 bg-amber-500/10 p-4 text-xs leading-relaxed text-amber-900 sm:flex-row sm:items-center dark:text-amber-200">
          <ShieldAlert className="h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
          <p>
            <strong className="font-semibold">Life-Safety Research Disclaimer:</strong> EvacuAI is an
            interactive AI evacuation research prototype using <strong>simulated</strong> sensor and
            hazard data unless connected to verified backend telemetry. It is{' '}
            <strong>not a certified life-safety system</strong> and must not replace approved fire
            alarms, emergency exits, building evacuation procedures, or trained first responders.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="md:col-span-2">
            <EvacuLogo />
            <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              AI-powered intelligent fire detection and interactive 3D multi-floor evacuation
              guidance engineered for human safety, clarity, and accessibility.
            </p>
          </div>
          <div>
            <h4 className="text-sm font-semibold text-slate-900 dark:text-white">Platform</h4>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link to="/demo" className="hover:text-brand-emeraldDark dark:hover:text-brand-emerald">
                  3D Building Demo
                </Link>
              </li>
              <li>
                <Link to="/navigate" className="hover:text-brand-emeraldDark dark:hover:text-brand-emerald">
                  Live Navigation
                </Link>
              </li>
              <li>
                <Link to="/routes" className="hover:text-brand-emeraldDark dark:hover:text-brand-emerald">
                  Route Comparison
                </Link>
              </li>
              <li>
                <Link to="/dashboard" className="hover:text-brand-emeraldDark dark:hover:text-brand-emerald">
                  Emergency Dashboard
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <h4 className="text-sm font-semibold text-slate-900 dark:text-white">Architecture</h4>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link to="/buildings" className="hover:text-brand-emeraldDark dark:hover:text-brand-emerald">
                  Public Building Search
                </Link>
              </li>
              <li>
                <Link to="/owner" className="hover:text-brand-emeraldDark dark:hover:text-brand-emerald">
                  Owner Registration Portal
                </Link>
              </li>
              <li>
                <a href="/#how-it-works" className="hover:text-brand-emeraldDark dark:hover:text-brand-emerald">
                  How It Works
                </a>
              </li>
              <li>
                <a href="/#about" className="hover:text-brand-emeraldDark dark:hover:text-brand-emerald">
                  About EvacuAI
                </a>
              </li>
              <li>
                <a href="/#contact" className="hover:text-brand-emeraldDark dark:hover:text-brand-emerald">
                  Contact
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-slate-200 pt-6 text-xs sm:flex-row dark:border-white/10">
          <p>© {new Date().getFullYear()} EvacuAI Research Prototype. All sensor alerts labeled simulated unless live.</p>
          <p className="font-mono text-[11px] opacity-80">Three.js · React Three Fiber · A* / Dijkstra · Express API Ready</p>
        </div>
      </div>
    </footer>
  );
}

