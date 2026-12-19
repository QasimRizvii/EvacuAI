import { Suspense, useEffect, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { ContactShadows, Html, OrbitControls, RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import type { ArchitecturalElement, ManagedFloor } from '../../types/platform';

interface GeneratedBuilding3DProps {
  floors: ManagedFloor[];
  activeFloorId: string;
  selectedElementId: string | null;
  onSelectElement?: (el: ArchitecturalElement) => void;
  showAllFloors?: boolean;
  underlayUrl?: string | null;
  showUnderlay?: boolean;
  underlayOpacity?: number;
  widthMeters?: number;
  depthMeters?: number;
  heightClassName?: string;
}

function FloorUnderlayPlane({
  url,
  width,
  depth,
  opacity,
}: {
  url: string;
  width: number;
  depth: number;
  opacity: number;
}) {
  const [tex, setTex] = useState<THREE.Texture | null>(null);

  useEffect(() => {
    let cancelled = false;
    const loader = new THREE.TextureLoader();
    loader.load(
      url,
      (loaded) => {
        if (cancelled) {
          loaded.dispose();
          return;
        }
        loaded.colorSpace = THREE.SRGBColorSpace;
        setTex(loaded);
      },
      undefined,
      () => setTex(null)
    );
    return () => {
      cancelled = true;
    };
  }, [url]);

  if (!tex) return null;
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]} receiveShadow>
      <planeGeometry args={[width, depth]} />
      <meshBasicMaterial map={tex} transparent opacity={opacity} depthWrite={false} />
    </mesh>
  );
}

function LushTree({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.7, 0]} castShadow>
        <cylinderGeometry args={[0.14, 0.22, 1.4, 7]} />
        <meshStandardMaterial color="#5b412e" roughness={0.9} />
      </mesh>
      <mesh position={[0, 1.85, 0]} castShadow>
        <dodecahedronGeometry args={[0.95, 1]} />
        <meshStandardMaterial color="#4e7d34" roughness={0.85} />
      </mesh>
      <mesh position={[0.45, 1.5, 0.35]} castShadow>
        <dodecahedronGeometry args={[0.62, 1]} />
        <meshStandardMaterial color="#679b44" roughness={0.85} />
      </mesh>
      <mesh position={[-0.4, 1.4, -0.25]} castShadow>
        <dodecahedronGeometry args={[0.55, 1]} />
        <meshStandardMaterial color="#3c6628" roughness={0.88} />
      </mesh>
    </group>
  );
}

function RoomFurniture({ roomType, width, depth }: { roomType?: ArchitecturalElement['roomType']; width: number; depth: number }) {
  if (roomType === 'bedroom') {
    const bw = Math.min(2.2, width * 0.45);
    const bd = Math.min(2.5, depth * 0.5);
    return (
      <group position={[0, 0.2, 0]}>
        {/* Area rug */}
        <mesh position={[0, 0.02, 0.1]} receiveShadow>
          <boxGeometry args={[bw * 1.45, 0.04, bd * 1.25]} />
          <meshStandardMaterial color="#475569" roughness={0.95} />
        </mesh>
        {/* Oak bed frame */}
        <RoundedBox args={[bw, 0.36, bd]} radius={0.05} position={[0, 0.2, -0.15]} castShadow receiveShadow>
          <meshStandardMaterial color="#785338" roughness={0.7} />
        </RoundedBox>
        {/* Crisp mattress */}
        <RoundedBox args={[bw - 0.18, 0.24, bd - 0.18]} radius={0.06} position={[0, 0.45, -0.15]} castShadow>
          <meshStandardMaterial color="#f1f5f9" roughness={0.85} />
        </RoundedBox>
        {/* Folded slate throw blanket */}
        <mesh position={[0, 0.57, bd * 0.16]} castShadow>
          <boxGeometry args={[bw - 0.12, 0.07, bd * 0.44]} />
          <meshStandardMaterial color="#64748b" roughness={0.9} />
        </mesh>
        {/* Pillows */}
        <RoundedBox args={[bw * 0.34, 0.16, 0.42]} radius={0.05} position={[-bw * 0.24, 0.61, -bd * 0.34]} castShadow>
          <meshStandardMaterial color="#e2e8f0" roughness={0.9} />
        </RoundedBox>
        <RoundedBox args={[bw * 0.34, 0.16, 0.42]} radius={0.05} position={[bw * 0.24, 0.61, -bd * 0.34]} castShadow>
          <meshStandardMaterial color="#e2e8f0" roughness={0.9} />
        </RoundedBox>
        {/* Nightstands + warm lamps */}
        <mesh position={[-bw * 0.68, 0.26, -bd * 0.32]} castShadow>
          <boxGeometry args={[0.52, 0.52, 0.48]} />
          <meshStandardMaterial color="#6d4c33" roughness={0.65} />
        </mesh>
        <mesh position={[bw * 0.68, 0.26, -bd * 0.32]} castShadow>
          <boxGeometry args={[0.52, 0.52, 0.48]} />
          <meshStandardMaterial color="#6d4c33" roughness={0.65} />
        </mesh>
        <mesh position={[bw * 0.68, 0.68, -bd * 0.32]}>
          <cylinderGeometry args={[0.14, 0.18, 0.22, 10]} />
          <meshStandardMaterial color="#fef3c7" emissive="#f59e0b" emissiveIntensity={1.6} />
        </mesh>
        <pointLight position={[0, 1.8, 0]} color="#ffe8b6" intensity={1.1} distance={6} decay={2} />
      </group>
    );
  }

  if (roomType === 'living') {
    return (
      <group position={[0, 0.2, 0]}>
        {/* Warm rug */}
        <mesh position={[0, 0.02, 0]} receiveShadow>
          <boxGeometry args={[Math.min(5.2, width * 0.78), 0.04, Math.min(4.2, depth * 0.76)]} />
          <meshStandardMaterial color="#8d8170" roughness={0.95} />
        </mesh>
        {/* L-shaped cream sectional sofa */}
        <RoundedBox args={[3.4, 0.52, 1.05]} radius={0.08} position={[0, 0.3, -1.35]} castShadow>
          <meshStandardMaterial color="#ece5d8" roughness={0.85} />
        </RoundedBox>
        <RoundedBox args={[1.05, 0.52, 2.5]} radius={0.08} position={[1.18, 0.3, -0.15]} castShadow>
          <meshStandardMaterial color="#ece5d8" roughness={0.85} />
        </RoundedBox>
        {/* Opposite loveseat */}
        <RoundedBox args={[2.3, 0.52, 0.92]} radius={0.08} position={[-0.25, 0.3, 1.4]} castShadow>
          <meshStandardMaterial color="#e6dfd1" roughness={0.85} />
        </RoundedBox>
        {/* Accent pillows */}
        <mesh position={[1.15, 0.65, -0.95]}>
          <boxGeometry args={[0.38, 0.32, 0.38]} />
          <meshStandardMaterial color="#ea580c" roughness={0.9} />
        </mesh>
        <mesh position={[-0.5, 0.65, 1.35]}>
          <boxGeometry args={[0.38, 0.28, 0.32]} />
          <meshStandardMaterial color="#eab308" roughness={0.9} />
        </mesh>
        {/* Coffee tables */}
        <RoundedBox args={[0.92, 0.32, 0.92]} radius={0.04} position={[-0.35, 0.22, -0.1]} castShadow>
          <meshStandardMaterial color="#d97706" roughness={0.4} />
        </RoundedBox>
        <RoundedBox args={[0.78, 0.28, 0.78]} radius={0.04} position={[0.45, 0.2, 0.25]} castShadow>
          <meshStandardMaterial color="#fef3c7" roughness={0.45} />
        </RoundedBox>
        <pointLight position={[0, 2.2, 0]} color="#ffefc8" intensity={1.5} distance={7.5} decay={2} />
      </group>
    );
  }

  if (roomType === 'bathroom') {
    return (
      <group position={[0, 0.2, 0]}>
        <mesh position={[-width * 0.28, 0.42, 0]} castShadow>
          <boxGeometry args={[0.85, 0.84, depth * 0.68]} />
          <meshStandardMaterial color="#78563c" roughness={0.6} />
        </mesh>
        <mesh position={[-width * 0.28, 0.86, 0]}>
          <boxGeometry args={[0.55, 0.14, 0.65]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.2} />
        </mesh>
        {/* Glass shower screen */}
        <mesh position={[width * 0.18, 1.05, 0]}>
          <boxGeometry args={[0.08, 2.1, depth * 0.78]} />
          <meshStandardMaterial color="#bae6fd" transparent opacity={0.35} />
        </mesh>
      </group>
    );
  }

  if (roomType === 'closet') {
    return (
      <group position={[0, 0.2, 0]}>
        <mesh position={[0, 0.85, -depth * 0.25]} castShadow>
          <boxGeometry args={[width * 0.86, 1.7, 0.55]} />
          <meshStandardMaterial color="#5c412d" roughness={0.75} />
        </mesh>
      </group>
    );
  }

  if (roomType === 'patio') {
    return (
      <group position={[0, 0.2, 0]}>
        <mesh position={[width * 0.32, 0.38, 0]}>
          <cylinderGeometry args={[0.38, 0.3, 0.6, 10]} />
          <meshStandardMaterial color="#94a3b8" roughness={0.7} />
        </mesh>
        <mesh position={[width * 0.32, 0.95, 0]} castShadow>
          <dodecahedronGeometry args={[0.62, 1]} />
          <meshStandardMaterial color="#4d7c0f" roughness={0.85} />
        </mesh>
      </group>
    );
  }

  return null;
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
  const h = el.height ?? 3.0;
  const t = el.thickness ?? 0.32;

  return (
    <group position={[cx, 0, cz]} rotation={[0, angle, 0]}>
      <mesh
        position={[0, h / 2, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onClick();
        }}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[length, h, t]} />
        <meshStandardMaterial
          color={selected ? '#00e6a0' : '#4b5563'}
          emissive={selected ? '#00e6a0' : '#000000'}
          emissiveIntensity={selected ? 0.35 : 0}
          roughness={0.78}
        />
      </mesh>
      {/* Crisp architectural cutaway top cap */}
      <mesh position={[0, h + 0.03, 0]}>
        <boxGeometry args={[length + 0.02, 0.06, t + 0.02]} />
        <meshStandardMaterial color={selected ? '#6ee7b7' : '#9ca3af'} roughness={0.6} />
      </mesh>
    </group>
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
      <group
        position={[el.x, 1.5, el.z]}
        onClick={(e) => {
          e.stopPropagation();
          onClick();
        }}
      >
        <mesh>
          <boxGeometry args={[w, 1.6, 0.42]} />
          <meshStandardMaterial color="#bae6fd" transparent opacity={0.55} metalness={0.2} roughness={0.1} />
        </mesh>
        <mesh>
          <boxGeometry args={[w + 0.14, 0.1, 0.46]} />
          <meshStandardMaterial color="#1e293b" />
        </mesh>
      </group>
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
        castShadow
      >
        <boxGeometry args={[w, 2.1, 0.16]} />
        <meshStandardMaterial color={selected ? '#00e6a0' : '#9a6b42'} roughness={0.55} />
      </mesh>
    );
  }

  if (el.type === 'extinguisher') {
    return (
      <mesh
        position={[el.x, 0.65, el.z]}
        onClick={(e) => {
          e.stopPropagation();
          onClick();
        }}
        castShadow
      >
        <cylinderGeometry args={[0.24, 0.24, 1.15, 12]} />
        <meshStandardMaterial color="#dc2626" emissive="#dc2626" emissiveIntensity={0.45} />
      </mesh>
    );
  }

  if (el.type === 'alarm') {
    return (
      <mesh
        position={[el.x, 1.35, el.z]}
        onClick={(e) => {
          e.stopPropagation();
          onClick();
        }}
      >
        <boxGeometry args={[0.42, 0.52, 0.22]} />
        <meshStandardMaterial color="#f59e0b" emissive="#f59e0b" emissiveIntensity={1.1} />
      </mesh>
    );
  }

  if (el.type === 'exit') {
    return (
      <group
        position={[el.x, 0.15, el.z]}
        onClick={(e) => {
          e.stopPropagation();
          onClick();
        }}
      >
        <mesh position={[0, 1.25, 0]} castShadow>
          <boxGeometry args={[Math.max(1.5, w), 2.35, 0.32]} />
          <meshStandardMaterial
            color="#00e6a0"
            emissive="#00e6a0"
            emissiveIntensity={selected ? 2.1 : 1.1}
          />
        </mesh>
        <pointLight position={[0, 1.5, 0.9]} color="#00e6a0" intensity={2.2} distance={6} decay={2} />
        <Html position={[0, 2.85, 0]} center distanceFactor={28}>
          <div className="pointer-events-none whitespace-nowrap rounded bg-emerald-950/95 px-2 py-0.5 text-[10px] font-bold tracking-wider text-brand-emerald shadow">
            EXIT · {el.label}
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
        {[0, 1, 2, 3, 4, 5, 6].map((i) => (
          <mesh key={i} position={[0, 0.2 + i * 0.42, -1.2 + i * 0.4]} castShadow>
            <boxGeometry args={[w * 0.8, 0.14, 0.36]} />
            <meshStandardMaterial color={selected ? '#00e6a0' : '#a16207'} roughness={0.6} />
          </mesh>
        ))}
      </group>
    );
  }

  if (el.type === 'elevator') {
    return (
      <mesh
        position={[el.x, 1.45, el.z]}
        onClick={(e) => {
          e.stopPropagation();
          onClick();
        }}
      >
        <boxGeometry args={[w, 2.85, d]} />
        <meshStandardMaterial color={selected ? '#00e6a0' : '#64748b'} transparent opacity={0.6} />
      </mesh>
    );
  }

  // Room or Corridor slab with sampled realistic color + furniture props!
  const floorColor = el.floorColor ?? (el.type === 'corridor' ? '#cbd5e1' : '#e2e8f0');

  return (
    <group
      position={[el.x, 0.1, el.z]}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
    >
      <mesh receiveShadow>
        <boxGeometry args={[w, 0.2, d]} />
        <meshStandardMaterial
          color={selected ? '#bae6fd' : floorColor}
          roughness={el.roomType === 'patio' ? 0.85 : 0.48}
          metalness={el.roomType === 'corridor' ? 0.08 : 0.02}
        />
      </mesh>
      <RoomFurniture roomType={el.roomType} width={w} depth={d} />
      <Html position={[0, 2.15, 0]} center distanceFactor={36}>
        <div className="pointer-events-none whitespace-nowrap rounded-md border border-white/20 bg-slate-900/75 px-1.5 py-0.5 text-[9.5px] font-semibold text-white backdrop-blur-sm">
          {el.label}
        </div>
      </Html>
    </group>
  );
}

/**
 * Architectural Showroom 3D Builder — reconstructs editable, lit, furnished 3D floors
 * directly from extracted 2D geometry (`ArchitecturalElement[]`) with optional
 * pixel-aligned floor-plan image underlay.
 */
export function GeneratedBuilding3D({
  floors,
  activeFloorId,
  selectedElementId,
  onSelectElement,
  showAllFloors = false,
  underlayUrl = null,
  showUnderlay = true,
  underlayOpacity = 0.42,
  widthMeters = 24,
  depthMeters = 21,
  heightClassName = 'h-[420px]',
}: GeneratedBuilding3DProps) {
  const visibleFloors = showAllFloors
    ? floors
    : floors.filter((f) => f.id === activeFloorId);

  return (
    <div
      className={`w-full overflow-hidden rounded-2xl border border-slate-200 bg-[#dfe6ee] dark:border-white/10 ${heightClassName}`}
    >
      <Suspense
        fallback={
          <div className="flex h-full items-center justify-center text-xs text-slate-500">
            Reconstructing 3D architectural model...
          </div>
        }
      >
        <Canvas camera={{ position: [0, 26, 19], fov: 38 }} shadows>
          <color attach="background" args={['#dde5ef']} />
          <hemisphereLight args={['#f8fafc', '#64748b', 0.95]} />
          <directionalLight
            position={[18, 30, 16]}
            intensity={1.55}
            color="#fff7ed"
            castShadow
            shadow-mapSize={[1024, 1024]}
            shadow-camera-left={-20}
            shadow-camera-right={20}
            shadow-camera-top={20}
            shadow-camera-bottom={-20}
          />
          <directionalLight position={[-18, 14, -14]} intensity={0.45} color="#dbeafe" />
          <OrbitControls enableDamping dampingFactor={0.08} maxPolarAngle={Math.PI / 2 - 0.04} />

          {/* Architectural lawn / courtyard base */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.22, 0]} receiveShadow>
            <planeGeometry args={[90, 90]} />
            <meshStandardMaterial color="#d2dbe5" roughness={0.95} />
          </mesh>

          {/* Subtle exterior landscaping trees echoing modern residential/campus plans */}
          <LushTree position={[-widthMeters * 0.56, -0.15, -depthMeters * 0.35]} scale={1.15} />
          <LushTree position={[-widthMeters * 0.55, -0.15, depthMeters * 0.12]} scale={1.25} />
          <LushTree position={[widthMeters * 0.56, -0.15, depthMeters * 0.34]} scale={1.2} />
          <LushTree position={[-widthMeters * 0.45, -0.15, depthMeters * 0.5]} scale={0.9} />

          {visibleFloors.map((floor, idx) => {
            const y = showAllFloors ? idx * (floor.heightMeters || 3.4) : 0;
            return (
              <group key={floor.id} position={[0, y, 0]}>
                {/* Concrete slab */}
                <RoundedBox
                  args={[widthMeters + 0.6, 0.28, depthMeters + 0.6]}
                  radius={0.08}
                  position={[0, -0.14, 0]}
                  receiveShadow
                  castShadow
                >
                  <meshStandardMaterial color="#cbd5e1" roughness={0.85} />
                </RoundedBox>

                {/* Optional pixel-aligned uploaded drawing underlay */}
                {!showAllFloors && showUnderlay && underlayUrl && (
                  <FloorUnderlayPlane
                    url={underlayUrl}
                    width={widthMeters}
                    depth={depthMeters}
                    opacity={underlayOpacity}
                  />
                )}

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

          <ContactShadows position={[0, -0.2, 0]} opacity={0.35} scale={48} blur={2.4} far={18} />
        </Canvas>
      </Suspense>
    </div>
  );
}
