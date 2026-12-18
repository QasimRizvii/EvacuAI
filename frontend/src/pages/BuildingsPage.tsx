import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Box,
  Building2,
  DoorOpen,
  Layers,
  MapPin,
  Search,
  Server,
} from 'lucide-react';
import { useEvacu } from '../context/EvacuContext';
import { fetchBackendBuildings } from '../services/apiClient';

export function BuildingsPage() {
  const { building, activeHazards, backendStatus } = useEvacu();
  const [query, setQuery] = useState('');
  const [backendBuildings, setBackendBuildings] = useState<
    Array<{ id: string; name: string; floors: string[] }>
  >([]);

  useEffect(() => {
    if (!backendStatus.connected) return;
    fetchBackendBuildings()
      .then(setBackendBuildings)
      .catch(() => setBackendBuildings([]));
  }, [backendStatus.connected]);

  const cards = [
    {
      id: building.id,
      name: building.name,
      location: building.location,
      type: building.type,
      floors: building.floors.length,
      rooms: building.nodes.length,
      exits: building.nodes.filter((n) => n.isExit).length,
      alerts: activeHazards.length,
      source: 'simulated' as const,
      desc: building.description,
    },
    ...backendBuildings.map((b) => ({
      id: b.id,
      name: b.name,
      location: 'Express Backend API · localhost:5000',
      type: 'Backend Graph Model',
      floors: b.floors.length,
      rooms: 17,
      exits: 3,
      alerts: backendStatus.activeBackendHazards,
      source: 'backend' as const,
      desc: 'Seeded multi-floor navigation graph exposed through /api/buildings and /api/evacuation/calculate.',
    })),
  ].filter(
    (c) =>
      c.name.toLowerCase().includes(query.toLowerCase()) ||
      c.location.toLowerCase().includes(query.toLowerCase()) ||
      c.type.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-extrabold text-slate-900 dark:text-white">
            Registered Buildings
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Select a digital twin to launch 3D evacuation exploration, live navigation, or command dashboard.
          </p>
        </div>
        <div className="relative w-full sm:w-80">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search buildings..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-9 pr-3 text-sm text-slate-900 outline-none focus:border-brand-emerald dark:border-white/15 dark:bg-[#0b1322] dark:text-white"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {cards.map((c) => (
          <div
            key={c.id}
            className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-6 transition hover:border-brand-emerald/60 dark:border-white/10 dark:bg-[#0a121e]"
          >
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-500/15 text-brand-emeraldDark dark:text-brand-emerald">
                  {c.source === 'backend' ? (
                    <Server className="h-5 w-5" />
                  ) : (
                    <Building2 className="h-5 w-5" />
                  )}
                </span>
                <div className="flex items-center gap-2">
                  <span className={c.source === 'backend' ? 'badge-live' : 'badge-simulated'}>
                    {c.source === 'backend' ? 'Live API' : '3D Digital Twin'}
                  </span>
                  {c.alerts > 0 && (
                    <span className="rounded-full bg-red-500/15 px-2.5 py-0.5 text-[11px] font-bold text-red-500">
                      {c.alerts} Alert{c.alerts > 1 ? 's' : ''}
                    </span>
                  )}
                </div>
              </div>

              <h2 className="mt-4 font-display text-xl font-bold text-slate-900 dark:text-white">
                {c.name}
              </h2>
              <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                <MapPin className="h-3.5 w-3.5" />
                {c.location} · {c.type}
              </p>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {c.desc}
              </p>

              <div className="mt-4 grid grid-cols-3 gap-2 text-center text-xs">
                <div className="rounded-xl bg-slate-50 p-2.5 dark:bg-white/5">
                  <Layers className="mx-auto h-4 w-4 text-cyan-500" />
                  <div className="mt-1 font-mono font-bold text-slate-900 dark:text-white">{c.floors}</div>
                  <div className="text-[10px] text-slate-500">Levels</div>
                </div>
                <div className="rounded-xl bg-slate-50 p-2.5 dark:bg-white/5">
                  <Box className="mx-auto h-4 w-4 text-purple-400" />
                  <div className="mt-1 font-mono font-bold text-slate-900 dark:text-white">{c.rooms}</div>
                  <div className="text-[10px] text-slate-500">Graph Nodes</div>
                </div>
                <div className="rounded-xl bg-slate-50 p-2.5 dark:bg-white/5">
                  <DoorOpen className="mx-auto h-4 w-4 text-brand-emeraldDark dark:text-brand-emerald" />
                  <div className="mt-1 font-mono font-bold text-slate-900 dark:text-white">{c.exits}</div>
                  <div className="text-[10px] text-slate-500">Safe Exits</div>
                </div>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
              <Link to="/demo" className="btn-emerald flex-1 py-2.5 text-xs">
                Launch 3D View <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                to="/navigate"
                className="btn-ghost-dark flex-1 py-2.5 text-xs"
              >
                Live Navigation
              </Link>
              <Link
                to="/dashboard"
                className="btn-ghost-dark py-2.5 text-xs"
              >
                Dashboard
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

