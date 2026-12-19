import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Layers,
  MapPin,
  Search,
  ShieldCheck,
  UploadCloud,
} from 'lucide-react';
import { useEvacu } from '../context/EvacuContext';
import { searchPublicBuildings } from '../services/platformClient';
import { BUILDING_CATEGORIES, type PublicBuildingSummary } from '../types/platform';

export function BuildingsPage() {
  const { building, activeHazards, backendStatus } = useEvacu();
  const [query, setQuery] = useState('');
  const [city, setCity] = useState('');
  const [category, setCategory] = useState('All');
  const [results, setResults] = useState<PublicBuildingSummary[]>([]);
  const [usingLocal, setUsingLocal] = useState(false);

  useEffect(() => {
    let active = true;
    searchPublicBuildings({ q: query, city, category })
      .then((list) => {
        if (!active) return;
        setResults(list);
        setUsingLocal(false);
      })
      .catch(() => {
        if (!active) return;
        setUsingLocal(true);
        const fallback: PublicBuildingSummary[] = (
          [
            {
              id: building.id,
              name: building.name,
              address: building.location,
              city: 'Metro Campus',
              category: 'College' as const,
              floorsCount: building.floors.length,
              floorCodes: building.floors.map((f) => f.code),
              mapAvailable: true,
              verificationStatus: 'approved' as const,
              emergencyStatus: activeHazards.length > 0 ? 'simulated_alert' : 'normal',
              description: building.description,
              publishedAt: new Date().toISOString(),
              source: 'simulated',
            },
          ] as PublicBuildingSummary[]
        ).filter((b) => {
          const hay = `${b.name} ${b.address} ${b.city} ${b.category}`.toLowerCase();
          if (query && !hay.includes(query.toLowerCase())) return false;
          if (city && !b.city.toLowerCase().includes(city.toLowerCase())) return false;
          if (category !== 'All' && b.category !== category) return false;
          return true;
        });
        setResults(fallback);
      });
    return () => {
      active = false;
    };
  }, [query, city, category, building, activeHazards.length, backendStatus.connected]);

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-display text-3xl font-extrabold text-slate-900 dark:text-white">
              Public Building Search
            </h1>
            <span className="badge-live">Approved Buildings Only</span>
          </div>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Search verified buildings by name, address, city, or category to view 2D/3D evacuation maps. Unverified drafts are hidden from public discovery.
          </p>
        </div>

        <Link to="/owner" className="btn-emerald px-5 py-2.5 text-xs">
          <UploadCloud className="h-4 w-4" /> Register Building / Owner Portal
        </Link>
      </div>

      {/* Search & Filter Bar */}
      <div className="mb-6 grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 md:grid-cols-12 dark:border-white/10 dark:bg-[#0a121e]">
        <div className="relative md:col-span-5">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search by building name or address..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2.5 pl-9 pr-3 text-sm text-slate-900 outline-none focus:border-brand-emerald dark:border-white/15 dark:bg-[#0f1a2b] dark:text-white"
          />
        </div>
        <div className="md:col-span-3">
          <input
            type="text"
            placeholder="Filter by city..."
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-brand-emerald dark:border-white/15 dark:bg-[#0f1a2b] dark:text-white"
          />
        </div>
        <div className="md:col-span-4">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-brand-emerald dark:border-white/15 dark:bg-[#0f1a2b] dark:text-white"
          >
            <option value="All">All Categories</option>
            {BUILDING_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>

      {usingLocal && (
        <p className="mb-4 text-xs text-amber-600 dark:text-amber-300">
          Showing local approved sample building (backend API offline).
        </p>
      )}

      {results.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500 dark:border-white/10 dark:bg-[#0a121e]">
          No approved public buildings matched your filters.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {results.map((b) => (
            <div
              key={b.id}
              className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-6 transition hover:border-brand-emerald/60 dark:border-white/10 dark:bg-[#0a121e]"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-500/15 text-brand-emeraldDark dark:text-brand-emerald">
                    <Building2 className="h-5 w-5" />
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:text-brand-emerald">
                      <ShieldCheck className="h-3.5 w-3.5" /> Approved
                    </span>
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-white/10 dark:text-slate-300">
                      {b.category}
                    </span>
                    {b.emergencyStatus !== 'normal' && (
                      <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-bold text-amber-600 dark:text-amber-300">
                        Simulated Alert
                      </span>
                    )}
                  </div>
                </div>

                <h2 className="mt-4 font-display text-xl font-bold text-slate-900 dark:text-white">
                  {b.name}
                </h2>
                <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                  <MapPin className="h-3.5 w-3.5" />
                  {b.address}{b.city ? `, ${b.city}` : ''}
                </p>
                {b.description && (
                  <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {b.description}
                  </p>
                )}

                <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-slate-600 dark:text-slate-300">
                  <span className="inline-flex items-center gap-1">
                    <Layers className="h-3.5 w-3.5 text-cyan-500" />
                    {b.floorsCount} floors ({b.floorCodes.join(', ')})
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <CheckCircle2 className="h-3.5 w-3.5 text-brand-emeraldDark dark:text-brand-emerald" />
                    {b.mapAvailable ? '2D/3D Map Available' : 'Map Pending'}
                  </span>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap gap-2">
                <Link to="/demo" className="btn-emerald flex-1 py-2.5 text-xs">
                  Open 2D/3D Map <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <Link to="/navigate" className="btn-ghost-dark flex-1 py-2.5 text-xs">
                  Evacuation Guidance
                </Link>
                <Link to="/dashboard" className="btn-ghost-dark py-2.5 text-xs">
                  Alerts
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
