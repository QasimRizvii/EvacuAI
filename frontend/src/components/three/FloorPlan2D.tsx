import { AlertTriangle, Flame, Navigation2 } from 'lucide-react';
import type {
  BuildingDefinition,
  BuildingNode,
  EvaluatedRoute,
  FloorCode,
  HazardEvent,
} from '../../types/evacuation';

interface FloorPlan2DProps {
  building: BuildingDefinition;
  floorCode: FloorCode;
  hazards: HazardEvent[];
  routes: EvaluatedRoute[];
  displayedRoute: EvaluatedRoute | null;
  showAllRoutes?: boolean;
  startNodeId?: string;
  inspectedNodeId?: string | null;
  onSelectNode?: (node: BuildingNode) => void;
  heightClassName?: string;
}

const VIEW_W = 860;
const VIEW_H = 520;

function mapX(x: number): number {
  return ((x + 15.5) / 31) * VIEW_W;
}

function mapY(z: number): number {
  return ((z + 10.2) / 20.4) * VIEW_H;
}

function mapW(w: number): number {
  return (w / 31) * VIEW_W;
}

function mapH(d: number): number {
  return (d / 20.4) * VIEW_H;
}

export function FloorPlan2D({
  building,
  floorCode,
  hazards,
  routes,
  displayedRoute,
  showAllRoutes = false,
  startNodeId,
  inspectedNodeId,
  onSelectNode,
  heightClassName = 'h-[480px]',
}: FloorPlan2DProps) {
  const floorNodes = building.nodes.filter((n) => n.floorCode === floorCode);
  const floorHazards = hazards.filter((h) => h.active && h.floorCode === floorCode);
  const hazardByNode = new Map<string, HazardEvent>();
  floorHazards.forEach((h) => hazardByNode.set(h.nodeId, h));

  const renderRoutePath = (route: EvaluatedRoute, stroke: string, width: number, dashed = false) => {
    const segments: BuildingNode[][] = [];
    let current: BuildingNode[] = [];

    for (const node of route.nodes) {
      if (node.floorCode === floorCode) {
        current.push(node);
      } else if (current.length > 0) {
        segments.push(current);
        current = [];
      }
    }
    if (current.length > 0) segments.push(current);

    return segments
      .filter((seg) => seg.length >= 2)
      .map((seg, idx) => {
        const d = seg
          .map((n, i) => `${i === 0 ? 'M' : 'L'} ${mapX(n.x).toFixed(1)} ${mapY(n.z).toFixed(1)}`)
          .join(' ');
        return (
          <path
            key={`${route.id}-${idx}`}
            d={d}
            fill="none"
            stroke={stroke}
            strokeWidth={width}
            strokeLinecap="round"
            strokeLinejoin="round"
            className={dashed ? '' : 'svg-route-flow'}
            strokeDasharray={dashed ? '8 8' : undefined}
            opacity={dashed ? 0.65 : 0.96}
          />
        );
      });
  };

  const floorMeta = building.floors.find((f) => f.code === floorCode);

  return (
    <div
      className={`relative w-full overflow-hidden rounded-2xl border border-slate-200 bg-[#0b1322] p-3 text-white dark:border-white/10 ${heightClassName}`}
    >
      <div className="mb-2 flex items-center justify-between px-1 text-xs">
        <div className="flex items-center gap-2">
          <span className="rounded-md bg-emerald-500/20 px-2 py-0.5 font-mono font-bold text-emerald-300">
            2D PLAN · {floorCode}
          </span>
          <span className="text-slate-300">{floorMeta?.name}</span>
        </div>
        <div className="flex items-center gap-3 text-[11px] text-slate-400">
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-brand-emerald" /> Safe Route
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-cyan-400" /> You
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-red-500" /> Hazard
          </span>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
        className="h-[calc(100%-28px)] w-full rounded-xl bg-[#070d18]"
        role="img"
        aria-label={`Interactive 2D floorplan for ${floorMeta?.name ?? floorCode}`}
      >
        <defs>
          <pattern id="grid2d" width="28" height="28" patternUnits="userSpaceOnUse">
            <path d="M 28 0 L 0 0 0 28" fill="none" stroke="rgba(148,163,184,0.08)" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width={VIEW_W} height={VIEW_H} fill="url(#grid2d)" />

        {/* Outer building shell */}
        <rect
          x={mapX(-14.2)}
          y={mapY(-9.2)}
          width={mapW(28.4)}
          height={mapH(18.4)}
          rx={14}
          fill="#0d1729"
          stroke="rgba(148,163,184,0.35)"
          strokeWidth={2.5}
        />

        {/* Room polygons */}
        {floorNodes.map((node) => {
          const rw = Math.max(46, mapW(node.width - 0.35));
          const rh = Math.max(38, mapH(node.depth - 0.35));
          const rx = mapX(node.x) - rw / 2;
          const ry = mapY(node.z) - rh / 2;
          const haz = hazardByNode.get(node.id);
          const isSelected = inspectedNodeId === node.id;
          const isStart = startNodeId === node.id;

          let fill = '#132033';
          let stroke = 'rgba(148,163,184,0.28)';
          if (node.type === 'corridor') fill = '#1a273c';
          if (node.type === 'staircase') {
            fill = '#12322d';
            stroke = 'rgba(22,224,136,0.5)';
          }
          if (node.isExit) {
            fill = '#065f46';
            stroke = '#16e088';
          }
          if (node.type === 'elevator') {
            fill = '#2c2220';
            stroke = 'rgba(245,158,11,0.45)';
          }
          if (haz) {
            fill = haz.type === 'fire' ? '#4c1419' : haz.type === 'smoke' ? '#2c3442' : '#422006';
            stroke = haz.type === 'fire' ? '#ef4444' : '#f59e0b';
          }
          if (isSelected) stroke = '#38bdf8';

          return (
            <g
              key={node.id}
              onClick={() => onSelectNode?.(node)}
              className="cursor-pointer transition-opacity hover:opacity-90"
            >
              <rect
                x={rx}
                y={ry}
                width={rw}
                height={rh}
                rx={7}
                fill={fill}
                stroke={stroke}
                strokeWidth={isSelected || haz || node.isExit ? 2.4 : 1.2}
              />
              <text
                x={mapX(node.x)}
                y={mapY(node.z) + (haz || isStart ? -4 : 3)}
                textAnchor="middle"
                fill={node.isExit ? '#a7f3d0' : '#e2e8f0'}
                fontSize="10.5"
                fontWeight="600"
              >
                {node.shortLabel ?? node.name.replace(/ \([A-Z0-9]+\)/, '')}
              </text>
              {haz && (
                <text
                  x={mapX(node.x)}
                  y={mapY(node.z) + 12}
                  textAnchor="middle"
                  fill={haz.type === 'fire' ? '#fca5a5' : '#fde68a'}
                  fontSize="9.5"
                  fontWeight="700"
                >
                  {haz.type.replace('_', ' ').toUpperCase()}
                </text>
              )}
              {isStart && !haz && (
                <text
                  x={mapX(node.x)}
                  y={mapY(node.z) + 12}
                  textAnchor="middle"
                  fill="#67e8f9"
                  fontSize="9.5"
                  fontWeight="700"
                >
                  START
                </text>
              )}
            </g>
          );
        })}

        {/* Secondary routes */}
        {showAllRoutes &&
          routes
            .filter((r) => r.id !== displayedRoute?.id)
            .map((r) => {
              const color =
                r.category === 'alternative'
                  ? '#38bdf8'
                  : r.category === 'longer'
                    ? '#f59e0b'
                    : '#ef4444';
              return renderRoutePath(r, color, r.category === 'blocked' ? 4 : 5, r.category === 'blocked');
            })}

        {/* Primary glowing route */}
        {displayedRoute &&
          renderRoutePath(
            displayedRoute,
            displayedRoute.category === 'blocked' ? '#ef4444' : '#16e088',
            7,
            displayedRoute.category === 'blocked'
          )}

        {/* Route waypoints & start pin */}
        {displayedRoute?.nodes
          .filter((n) => n.floorCode === floorCode)
          .map((n, idx) => (
            <circle
              key={`wp-${n.id}-${idx}`}
              cx={mapX(n.x)}
              cy={mapY(n.z)}
              r={n.id === startNodeId ? 9 : n.isExit ? 8 : 4.5}
              fill={n.id === startNodeId ? '#22d3ee' : n.isExit ? '#16e088' : '#ecfdf5'}
              stroke="#050911"
              strokeWidth={2}
            />
          ))}
      </svg>

      {floorHazards.length > 0 && (
        <div className="pointer-events-none absolute bottom-5 left-5 flex items-center gap-2 rounded-xl border border-red-500/50 bg-red-950/85 px-3 py-1.5 text-xs text-red-100 backdrop-blur-md">
          {floorHazards[0].type === 'fire' ? (
            <Flame className="h-3.5 w-3.5 text-red-400" />
          ) : (
            <AlertTriangle className="h-3.5 w-3.5 text-amber-400" />
          )}
          <span>
            {floorHazards.length} active simulated alert{floorHazards.length > 1 ? 's' : ''} on {floorCode}
          </span>
        </div>
      )}

      {!floorNodes.some((n) => displayedRoute?.nodeIds.includes(n.id)) && displayedRoute && (
        <div className="pointer-events-none absolute bottom-5 right-5 flex items-center gap-1.5 rounded-xl border border-white/15 bg-slate-900/85 px-3 py-1.5 text-[11px] text-slate-300 backdrop-blur-md">
          <Navigation2 className="h-3.5 w-3.5 text-brand-emerald" />
          Route traverses other floors
        </div>
      )}
    </div>
  );
}

