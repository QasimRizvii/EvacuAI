import { Flame } from 'lucide-react';
import type { BuildingFloor, FloorCode, HazardEvent } from '../../types/evacuation';

interface FloorSelectorRailProps {
  floors: BuildingFloor[];
  activeFloor: FloorCode;
  onSelectFloor: (code: FloorCode) => void;
  hazards: HazardEvent[];
  compact?: boolean;
  labelMode?: 'code' | 'full';
}

export function FloorSelectorRail({
  floors,
  activeFloor,
  onSelectFloor,
  hazards,
  compact = true,
  labelMode = 'code',
}: FloorSelectorRailProps) {
  const sorted = [...floors].sort((a, b) => b.level - a.level);

  return (
    <div
      className="flex flex-col gap-1 rounded-2xl border border-white/15 bg-[#070f1c]/85 p-1.5 backdrop-blur-xl shadow-glass"
      role="tablist"
      aria-label="Floor selector"
    >
      {sorted.map((floor) => {
        const isActive = floor.code === activeFloor;
        const floorAlerts = hazards.filter((h) => h.active && h.floorCode === floor.code);
        const hasFire = floorAlerts.some((h) => h.type === 'fire');
        const hasOther = floorAlerts.length > 0 && !hasFire;

        return (
          <button
            key={floor.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onSelectFloor(floor.code)}
            title={`${floor.name}${floorAlerts.length ? ` (${floorAlerts.length} alert)` : ''}`}
            className={`relative flex items-center justify-between gap-2 rounded-xl font-mono font-bold transition-all ${
              labelMode === 'full' ? 'px-3 py-2 text-xs' : compact ? 'h-9 w-9 justify-center text-xs' : 'h-10 w-10 justify-center text-xs'
            } ${
              isActive
                ? 'border border-brand-emerald bg-brand-emerald/20 text-brand-emerald shadow-emerald-glow'
                : 'border border-transparent text-slate-300 hover:bg-white/10 hover:text-white'
            }`}
          >
            <span>{labelMode === 'full' ? floor.name : floor.code}</span>
            {hasFire && (
              <span
                className={`${
                  labelMode === 'full' ? '' : 'absolute -right-0.5 -top-0.5'
                } flex h-2.5 w-2.5 items-center justify-center rounded-full bg-red-500 ring-2 ring-[#070f1c]`}
              >
                {labelMode === 'full' && <Flame className="h-2.5 w-2.5 text-white" />}
              </span>
            )}
            {hasOther && (
              <span
                className={`${
                  labelMode === 'full' ? '' : 'absolute -right-0.5 -top-0.5'
                } h-2 w-2 rounded-full bg-amber-400 ring-2 ring-[#070f1c]`}
              />
            )}
          </button>
        );
      })}
    </div>
  );
}

