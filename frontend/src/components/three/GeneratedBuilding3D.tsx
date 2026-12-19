import { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { Html, OrbitControls } from '@react-three/drei';
import type { ArchitecturalElement, ManagedFloor } from '../../types/platform';

interface GeneratedBuilding3DProps {
  floors: ManagedFloor[];
  activeFloorId: string;
  selectedElementId: string | null;
  onSelectElement?: (el: ArchitecturalElement) => void;
  showAllFloors?: boolean;
  heightClassName?: string;
}

function WallMesh({
  el,
  selected,
  onClick,
}: {
  el: ArchitecturalElement;
  selected: boolean;
  onClick: () => void;
}) {
  const x1 = el.x;
  const z1 = el.z;
  const x2 = el.x2 ?? el.x + (el.width ?? 6);
  const z2 = el.z2 ?? el.z;
  const dx = x2 - x1;
  const dz = z2 - z1;
  const length = Math.max(0.4, Math.sqrt(dx * dx + dz * dz));
  const angle = -Math.atan2(dz, dx);
  const cx = (x1 + x2) / 2;
  const cz = (z1 + z2) / 2;
  const h = el.height ?? 3.1;
  const t = el.thickness ?? 0.28;

  return (
    <mesh
      position={[cx, h / 2, cz]}
      rotation={[0, angle, 0]}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      castShadow
      receiveShadow
    >
      <boxGeometry args={[length, h, t]} />
      <meshStandardMaterial
        color={selected ? '#00e6a0' : '#334155'}
        emissive={selected ? '#00e6a0' : '#000000'}
        emissiveIntensity={selected ? 0.45 : 0}
        roughness={0.7}
      />
    </mesh>
  );
}

function ElementMesh({
  el,
  selected,
  onClick,
}: {
  el: ArchitecturalElement;
  selected: boolean;
  onClick: () => void;
}) {
  if (el.type === 'wall') {
    return <WallMesh el={el} selected={selected} onClick={onClick} />;
  }

  const w = el.width ?? 3;
  const d = el.depth ?? 3;

  if (el.type === 'window') {
    return (
      <mesh
        position={[el.x, 1.5, el.z]}
        onClick={(e) => {
          e.stopPropagation();
          onClick();
        }}
      >
        <boxGeometry args={[w, 1.5, 0.36]} />
        <meshStandardMaterial
          color={selected ? '#00e6a0' : '#38bdf8'}
          transparent
          opacity={0.55}
          emissive="#0284c7"
          emissiveIntensity={0.4}
        />
      </mesh>
    );
  }

  if (el.type === 'door') {
    return (
      <mesh
        position={[el.x, 1.05, el.z]}
        onClick={(e) => {
          e.stopPropagation();
          onClick();
        }}
      >
        <boxGeometry args={[w, 2.1, 0.38]} />
        <meshStandardMaterial color={selected ? '#00e6a0' : '#fbbf24'} roughness={0.5} />
      </mesh>
    );
  }

  if (el.type === 'extinguisher') {
    return (
      <group
        position={[el.x, 0.65, el.z]}
        onClick={(e) => {
          e.stopPropagation();
          onClick();
        }}
      >
        <mesh>
          <cylinderGeometry args={[0.25, 0.25, 1.1, 10]} />
          <meshStandardMaterial color="#ef4444" emissive={selected ? '#00e6a0' : '#dc2626'} emissiveIntensity={0.6} />
        </mesh>
      </group>
    );
  }

  if (el.type === 'alarm') {
    return (
      <mesh
        position={[el.x, 1.25, el.z]}
        onClick={(e) => {
          e.stopPropagation();
          onClick();
        }}
      >
        <boxGeometry args={[0.45, 0.55, 0.25]} />
        <meshStandardMaterial color="#f59e0b" emissive="#f59e0b" emissiveIntensity={1.2} />
      </mesh>
    );
  }

  if (el.type === 'exit') {
    return (
      <group
        position={[el.x, 0.2, el.z]}
        onClick={(e) => {
          e.stopPropagation();
          onClick();
        }}
      >
        <mesh position={[0, 1.25, 0]}>
          <boxGeometry args={[Math.max(1.6, w), 2.4, Math.max(0.6, d * 0.35)]} />
          <meshStandardMaterial
            color="#00e6a0"
            emissive="#00e6a0"
            emissiveIntensity={selected ? 2.4 : 1.5}
          />
        </mesh>
        <Html position={[0, 2.9, 0]} center distanceFactor={28}>
          <div className="pointer-events-none whitespace-nowrap rounded bg-emerald-950/90 px-1.5 py-0.5 text-[10px] font-bold text-brand-emerald">
            EXIT
          </div>
        </Html>
      </group>
    );
  }

  if (el.type === 'staircase') {
    return (
      <group
        position={[el.x, 0.15, el.z]}
        onClick={(e) => {
          e.stopPropagation();
          onClick();
        }}
      >
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <mesh key={i} position={[0, 0.22 + i * 0.45, -1.1 + i * 0.42]}>
            <boxGeometry args={[w * 0.78, 0.16, 0.38]} />
            <meshStandardMaterial color={selected ? '#00e6a0' : '#14b8a6'} />
          </mesh>
        ))}
      </group>
    );
  }

  if (el.type === 'elevator') {
    return (
      <mesh
        position={[el.x, 1.4, el.z]}
        onClick={(e) => {
          e.stopPropagation();
          onClick();
        }}
      >
        <boxGeometry args={[w, 2.8, d]} />
        <meshStandardMaterial
          color={selected ? '#00e6a0' : '#64748b'}
          transparent
          opacity={0.62}
        />
      </mesh>
    );
  }

  // Room or corridor floor slab
  const padColor =
    el.type === 'corridor'
      ? '#1e293b'
      : selected
        ? '#0284c7'
        : '#1e3a5f';

  return (
    <group
      position={[el.x, 0.12, el.z]}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
    >
      <mesh receiveShadow>
        <boxGeometry args={[w, 0.18, d]} />
        <meshStandardMaterial
          color={padColor}
          emissive={selected ? '#0ea5e9' : '#000000'}
          emissiveIntensity={selected ? 0.45 : 0}
          roughness={0.65}
        />
      </mesh>
      <Html position={[0, 0.65, 0]} center distanceFactor={30}>
        <div className="pointer-events-none whitespace-nowrap rounded bg-slate-950/75 px-1.5 py-0.5 text-[10px] font-semibold text-slate-200">
          {el.label}
        </div>
      </Html>
    </group>
  );
}

/**
 * Reconstructs actual editable 3D building geometry directly from extracted 2D elements
 * (walls, rooms, corridors, doors, windows, stairs, elevators, exits, extinguishers, alarms).
 */
export function GeneratedBuilding3D({
  floors,
  activeFloorId,
  selectedElementId,
  onSelectElement,
  showAllFloors = false,
  heightClassName = 'h-[420px]',
}: GeneratedBuilding3DProps) {
  const visibleFloors = showAllFloors
    ? floors
    : floors.filter((f) => f.id === activeFloorId);

  return (
    <div className={`w-full overflow-hidden rounded-2xl border border-slate-200 bg-[#070d18] dark:border-white/10 ${heightClassName}`}>
      <Suspense
        fallback={
          <div className="flex h-full items-center justify-center text-xs text-slate-400">
            Loading 3D geometry preview...
          </div>
        }
      >
        <Canvas camera={{ position: [22, 18, 24], fov: 42 }} shadows>
          <color attach="background" args={['#070d18']} />
          <ambientLight intensity={0.65} />
          <directionalLight position={[18, 30, 18]} intensity={1.3} castShadow />
          <OrbitControls enableDamping dampingFactor={0.08} maxPolarAngle={Math.PI / 2 - 0.05} />
          <gridHelper args={[60, 30, '#1e3a4c', '#0f1c2e']} position={[0, -0.05, 0]} />

          {visibleFloors.map((floor, idx) => {
            const y = showAllFloors ? idx * (floor.heightMeters || 3.6) : 0;
            return (
              <group key={floor.id} position={[0, y, 0]}>
                <mesh position={[0, -0.08, 0]} receiveShadow>
                  <boxGeometry args={[29, 0.16, 19]} />
                  <meshStandardMaterial color="#111b2c" roughness={0.85} />
                </mesh>
                {floor.elements.map((el) => (
                  <ElementMesh
                    key={el.id}
                    el={el}
                    selected={selectedElementId === el.id}
                    onClick={() => onSelectElement?.(el)}
                  />
                ))}
              </group>
            );
          })}
        </Canvas>
      </Suspense>
    </div>
  );
}
