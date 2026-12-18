import type { BuildingFloor, FloorCode, HazardEvent } from '../../types/evacuation';

interface ExplodedMiniMapProps {
  floors: BuildingFloor[];
  activeFloor: FloorCode;
  hazards: HazardEvent[];
  onSelectFloor: (code: FloorCode) => void;
}

/**
 * Compact isometric stacked floor overview inspired by Reference 2's Live Navigation top-right widget.
 */
export function ExplodedMiniMap({
  floors,
  activeFloor,
  hazards,
  onSelectFloor,
}: ExplodedMiniMapProps) {
  const sorted = [...floors].sort((a, b) => b.level - a.level);

  return (
    <div className="rounded-2xl border border-white/15 bg-[#070f1c]/80 p-3 backdrop-blur-xl shadow-glass">
      <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
        Floor Stack
      </div>
      <div className="flex flex-col gap-1.5">
        {sorted.map((floor) => {
          const isActive = floor.code === activeFloor;
          const hasFire = hazards.some((h) => h.active && h.floorCode === floor.code && h.type === 'fire');
          const hasWarn = hazards.some((h) => h.active && h.floorCode === floor.code && h.type !== 'fire');

          return (
            <button
              key={floor.id}
              type="button"
              onClick={() => onSelectFloor(floor.code)}
              className="group flex items-center gap-2.5 text-left"
              title={`Switch to ${floor.name}`}
            >
              <span
                className={`h-3 w-12 rounded-sm border transition-all ${
                  isActive
                    ? 'scale-105 border-brand-emerald bg-brand-emerald/45 shadow-emerald-glow'
                    : hasFire
                      ? 'border-red-400/70 bg-red-500/35'
                      : hasWarn
                        ? 'border-amber-400/60 bg-amber-500/25'
                        : 'border-white/15 bg-white/10 group-hover:bg-white/20'
                }`}
                style={{
                  transform: 'skewX(-28deg)',
                }}
              />
              <span
                className={`font-mono text-[11px] font-bold ${
                  isActive
                    ? 'text-brand-emerald'
                    : hasFire
                      ? 'text-red-400'
                      : hasWarn
                        ? 'text-amber-300'
                        : 'text-slate-300'
                }`}
              >
                {floor.code}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

