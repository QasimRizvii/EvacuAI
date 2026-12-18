import { Component, Suspense, useEffect, useMemo, useRef, type ReactNode } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Html, OrbitControls, RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { useTheme } from '../../context/ThemeContext';
import type {
  BuildingDefinition,
  BuildingFloor,
  BuildingNode,
  EvaluatedRoute,
  FloorCode,
  HazardEvent,
} from '../../types/evacuation';

interface BuildingScene3DProps {
  building: BuildingDefinition;
  activeFloor: FloorCode;
  visibleFloors: Record<FloorCode, boolean>;
  explodedView?: boolean;
  cutawayMode?: boolean;
  hazards: HazardEvent[];
  routes: EvaluatedRoute[];
  displayedRoute: EvaluatedRoute | null;
  showAllRoutes?: boolean;
  startNodeId?: string;
  inspectedNodeId?: string | null;
  onSelectNode?: (node: BuildingNode) => void;
  heightClassName?: string;
  compact?: boolean;
  showLabels?: boolean;
  cameraPreset?: 'iso' | 'front' | 'top' | 'nav';
  autoRotate?: boolean;
  focusFloorOnly?: boolean;
  activeStepIndex?: number;
  forceDark?: boolean;
}

class CanvasErrorBoundary extends Component<
  { children: ReactNode; fallback: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

function getFloorYOffset(floor: BuildingFloor, explodedView: boolean): number {
  const base = floor.elevation + 3.6; // shift B1 to y=0, G to 3.6, 2F to 10.8, R to 18
  if (!explodedView) return base;
  return base + (floor.level + 1) * 2.15;
}

function getRoomColor(type: BuildingNode['type'], isDark: boolean): string {
  switch (type) {
    case 'corridor':
      return isDark ? '#1e293b' : '#cbd5e1';
    case 'lab':
      return isDark ? '#1c2b3d' : '#bfdbfe';
    case 'classroom':
      return isDark ? '#253144' : '#e2e8f0';
    case 'conference':
      return isDark ? '#293548' : '#fde68a';
    case 'office':
      return isDark ? '#232c3d' : '#e0e7ff';
    case 'lobby':
      return isDark ? '#20323e' : '#ccfbf1';
    case 'staircase':
      return isDark ? '#1d3632' : '#bbf7d0';
    case 'elevator':
      return isDark ? '#3a2b25' : '#fed7aa';
    case 'exit':
      return '#059669';
    case 'refuge':
      return '#047857';
    default:
      return isDark ? '#182230' : '#d1d5db';
  }
}

function AnimatedFire({ position, intensity = 1 }: { position: [number, number, number]; intensity?: number }) {
  const flameRef = useRef<THREE.Group>(null);
  const lightRef = useRef<THREE.PointLight>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (flameRef.current) {
      flameRef.current.children.forEach((child, i) => {
        const s = 0.85 + Math.sin(t * (7 + i * 2.3) + i) * 0.22;
        child.scale.set(0.9 + Math.cos(t * 6 + i) * 0.12, s * intensity, 0.9 + Math.sin(t * 5 + i) * 0.12);
        child.rotation.y = t * (i % 2 === 0 ? 1.1 : -1.4);
      });
    }
    if (lightRef.current) {
      lightRef.current.intensity = (6 + Math.sin(t * 14) * 2.4) * intensity;
    }
  });

  return (
    <group position={position}>
      {/* Glowing fire base */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.12, 0]}>
        <circleGeometry args={[1.6 * intensity, 24]} />
        <meshBasicMaterial color="#ff3b30" transparent opacity={0.42} depthWrite={false} />
      </mesh>
      <group ref={flameRef} position={[0, 0.2, 0]}>
        <mesh position={[0, 0.95, 0]}>
          <coneGeometry args={[0.85, 2.1, 8]} />
          <meshStandardMaterial color="#ff4500" emissive="#ff3b14" emissiveIntensity={2.6} transparent opacity={0.9} />
        </mesh>
        <mesh position={[0.45, 0.72, 0.25]}>
          <coneGeometry args={[0.55, 1.5, 7]} />
          <meshStandardMaterial color="#ff8c00" emissive="#ff6a00" emissiveIntensity={2.4} transparent opacity={0.86} />
        </mesh>
        <mesh position={[-0.4, 0.78, -0.3]}>
          <coneGeometry args={[0.58, 1.65, 7]} />
          <meshStandardMaterial color="#ffbe0b" emissive="#ff9f0a" emissiveIntensity={2.2} transparent opacity={0.88} />
        </mesh>
      </group>
      <pointLight ref={lightRef} color="#ff5a1f" intensity={7} distance={10} decay={2} position={[0, 1.4, 0]} />
    </group>
  );
}

function AnimatedSmoke({ position, dense = false }: { position: [number, number, number]; dense?: boolean }) {
  const groupRef = useRef<THREE.Group>(null);
  const seeds = useMemo(
    () =>
      Array.from({ length: dense ? 7 : 5 }, (_, i) => ({
        offset: i * 1.15,
        angle: i * 1.37,
        radius: 0.45 + (i % 3) * 0.42,
      })),
    [dense]
  );

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (!groupRef.current) return;
    groupRef.current.children.forEach((puff, i) => {
      const s = seeds[i];
      const cycle = ((t * 0.45 + s.offset) % 3.8) / 3.8;
      puff.position.set(
        Math.cos(s.angle + t * 0.25) * s.radius * (0.6 + cycle * 1.2),
        0.5 + cycle * (dense ? 3.2 : 2.6),
        Math.sin(s.angle + t * 0.2) * s.radius * (0.6 + cycle * 1.1)
      );
      const scale = 0.45 + cycle * (dense ? 1.25 : 0.95);
      puff.scale.setScalar(scale);
      const mat = (puff as THREE.Mesh).material as THREE.MeshStandardMaterial;
      mat.opacity = Math.sin(cycle * Math.PI) * (dense ? 0.42 : 0.28);
    });
  });

  return (
    <group ref={groupRef} position={position}>
      {seeds.map((_, i) => (
        <mesh key={i}>
          <icosahedronGeometry args={[0.75, 1]} />
          <meshStandardMaterial color={dense ? '#64748b' : '#94a3b8'} transparent opacity={0.28} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
}

function PulsingBeacon({
  position,
  color,
  radius = 1.4,
}: {
  position: [number, number, number];
  color: string;
  radius?: number;
}) {
  const ringRef = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (!ringRef.current) return;
    const pulse = (clock.getElapsedTime() * 0.9) % 1;
    ringRef.current.scale.setScalar(0.55 + pulse * 1.15);
    const mat = ringRef.current.material as THREE.MeshBasicMaterial;
    mat.opacity = (1 - pulse) * 0.72;
  });
  return (
    <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]} position={position}>
      <ringGeometry args={[radius * 0.72, radius, 28]} />
      <meshBasicMaterial color={color} transparent opacity={0.6} side={THREE.DoubleSide} depthWrite={false} />
    </mesh>
  );
}

function StaircaseGeometry({
  position,
  height,
  isBlocked,
  color,
}: {
  position: [number, number, number];
  height: number;
  isBlocked: boolean;
  color: string;
}) {
  const steps = 8;
  return (
    <group position={position}>
      {Array.from({ length: steps }, (_, i) => {
        const y = ((i + 0.5) / steps) * height;
        const z = -1.1 + (i / steps) * 2.2;
        return (
          <mesh key={i} position={[0, y, z]} castShadow receiveShadow>
            <boxGeometry args={[2.1, 0.14, 0.34]} />
            <meshStandardMaterial color={isBlocked ? '#7f1d1d' : color} roughness={0.6} metalness={0.2} />
          </mesh>
        );
      })}
      {isBlocked && (
        <group position={[0, 1.3, 0]}>
          <mesh rotation={[0, 0, Math.PI / 6]}>
            <boxGeometry args={[2.8, 0.25, 0.18]} />
            <meshStandardMaterial color="#ef4444" emissive="#dc2626" emissiveIntensity={1.6} />
          </mesh>
          <mesh rotation={[0, 0, -Math.PI / 6]}>
            <boxGeometry args={[2.8, 0.25, 0.18]} />
            <meshStandardMaterial color="#ef4444" emissive="#dc2626" emissiveIntensity={1.6} />
          </mesh>
        </group>
      )}
    </group>
  );
}

function AnimatedRouteTube({
  points,
  color,
  emissive,
  radius = 0.24,
  animatedPeople = false,
  opacity = 0.96,
}: {
  points: THREE.Vector3[];
  color: string;
  emissive: string;
  radius?: number;
  animatedPeople?: boolean;
  opacity?: number;
}) {
  const arrowsRef = useRef<THREE.Group>(null);
  const peopleRef = useRef<THREE.Group>(null);

  const curve = useMemo(() => {
    if (points.length < 2) return null;
    return new THREE.CatmullRomCurve3(points, false, 'catmullrom', 0.12);
  }, [points]);

  const tubeGeo = useMemo(() => {
    if (!curve) return null;
    return new THREE.TubeGeometry(curve, Math.max(24, points.length * 14), radius, 10, false);
  }, [curve, points.length, radius]);

  useEffect(() => {
    return () => {
      tubeGeo?.dispose();
    };
  }, [tubeGeo]);

  useFrame(({ clock }) => {
    if (!curve) return;
    const t = clock.getElapsedTime();
    if (arrowsRef.current) {
      const count = arrowsRef.current.children.length;
      arrowsRef.current.children.forEach((child, idx) => {
        const u = ((t * 0.22 + idx / count) % 1 + 1) % 1;
        const pos = curve.getPointAt(u);
        const tangent = curve.getTangentAt(u);
        child.position.copy(pos);
        child.position.y += 0.22;
        child.lookAt(pos.clone().add(tangent));
      });
    }
    if (peopleRef.current) {
      const count = peopleRef.current.children.length;
      peopleRef.current.children.forEach((child, idx) => {
        const u = ((t * 0.1 + idx / count) % 1 + 1) % 1;
        const pos = curve.getPointAt(u);
        const bob = Math.abs(Math.sin(t * 7 + idx * 2)) * 0.12;
        child.position.set(pos.x, pos.y + 0.15 + bob, pos.z);
      });
    }
  });

  if (!curve || !tubeGeo) return null;

  return (
    <group>
      {/* Glowing main ribbon tube */}
      <mesh geometry={tubeGeo}>
        <meshStandardMaterial
          color={color}
          emissive={emissive}
          emissiveIntensity={1.85}
          transparent
          opacity={opacity}
          roughness={0.2}
        />
      </mesh>
      {/* Directional flowing arrows */}
      <group ref={arrowsRef}>
        {Array.from({ length: Math.min(10, Math.max(4, points.length)) }, (_, i) => (
          <mesh key={i} rotation={[Math.PI / 2, 0, 0]}>
            <coneGeometry args={[radius * 1.55, radius * 2.9, 4]} />
            <meshBasicMaterial color="#ecfdf5" transparent opacity={0.95} />
          </mesh>
        ))}
      </group>
      {/* Evacuating occupant silhouettes */}
      {animatedPeople && (
        <group ref={peopleRef}>
          {[0, 1, 2].map((i) => (
            <group key={i}>
              <mesh position={[0, 0.55, 0]}>
                <capsuleGeometry args={[0.2, 0.45, 4, 8]} />
                <meshStandardMaterial color="#e2fced" emissive="#16e088" emissiveIntensity={1.1} />
              </mesh>
              <mesh position={[0, 1.02, 0]}>
                <sphereGeometry args={[0.2, 10, 10]} />
                <meshStandardMaterial color="#ffffff" emissive="#34d399" emissiveIntensity={0.8} />
              </mesh>
            </group>
          ))}
        </group>
      )}
    </group>
  );
}

function CameraController({
  preset,
  explodedView,
}: {
  preset?: 'iso' | 'front' | 'top' | 'nav';
  explodedView: boolean;
}) {
  const { camera } = useThree();
  const targetPos = useMemo(() => {
    const yBoost = explodedView ? 5 : 0;
    switch (preset) {
      case 'front':
        return new THREE.Vector3(0, 13 + yBoost, 44);
      case 'top':
        return new THREE.Vector3(0, 48 + yBoost, 12);
      case 'nav':
        return new THREE.Vector3(24, 22 + yBoost, 28);
      case 'iso':
      default:
        return new THREE.Vector3(28, 22 + yBoost, 31);
    }
  }, [preset, explodedView]);

  useEffect(() => {
    camera.position.lerp(targetPos, 0.65);
    camera.lookAt(0, 9.5 + (explodedView ? 4 : 0), 0);
  }, [camera, targetPos, explodedView]);

  return null;
}

function BuildingInner(props: BuildingScene3DProps & { isDark: boolean }) {
  const {
    building,
    activeFloor,
    visibleFloors,
    explodedView = false,
    cutawayMode = false,
    hazards,
    routes,
    displayedRoute,
    showAllRoutes = false,
    startNodeId,
    inspectedNodeId,
    onSelectNode,
    showLabels = false,
    cameraPreset = 'iso',
    autoRotate = false,
    focusFloorOnly = false,
    isDark,
  } = props;

  const floorYMap = useMemo(() => {
    const map: Record<FloorCode, number> = { B1: 0, G: 3.6, '1F': 7.2, '2F': 10.8, '3F': 14.4, R: 18 };
    building.floors.forEach((f) => {
      map[f.code] = getFloorYOffset(f, explodedView);
    });
    return map;
  }, [building.floors, explodedView]);

  const activeLevel = useMemo(
    () => building.floors.find((f) => f.code === activeFloor)?.level ?? 2,
    [building.floors, activeFloor]
  );

  const hazardByNode = useMemo(() => {
    const m = new Map<string, HazardEvent[]>();
    for (const h of hazards) {
      if (!h.active) continue;
      const list = m.get(h.nodeId) ?? [];
      list.push(h);
      m.set(h.nodeId, list);
    }
    return m;
  }, [hazards]);

  const toRouteVectors = (route: EvaluatedRoute, yExtra = 0.38) => {
    return route.nodes.map((n) => new THREE.Vector3(n.x, floorYMap[n.floorCode] + yExtra, n.z));
  };

  const emergencyOn = hazards.some((h) => h.active && (h.type === 'fire' || h.type === 'smoke'));

  return (
    <>
      <color attach="background" args={[isDark ? '#060c16' : '#dfe8f3']} />
      <fog attach="fog" args={[isDark ? '#060c16' : '#dfe8f3', 48, 105]} />

      {/* Architectural Lighting Rig */}
      <ambientLight intensity={isDark ? 0.45 : 0.78} />
      <hemisphereLight args={[isDark ? '#60a5fa' : '#ffffff', isDark ? '#0f172a' : '#94a3b8', isDark ? 0.65 : 0.9]} />
      <directionalLight
        position={[24, 38, 22]}
        intensity={isDark ? 1.35 : 1.75}
        castShadow
        shadow-mapSize={[1024, 1024]}
      />
      <directionalLight position={[-22, 18, -18]} intensity={0.45} color={isDark ? '#22d3ee' : '#e0f2fe'} />

      <CameraController preset={cameraPreset} explodedView={explodedView} />
      <OrbitControls
        enableDamping
        dampingFactor={0.07}
        minDistance={12}
        maxDistance={72}
        maxPolarAngle={Math.PI / 2 - 0.04}
        autoRotate={autoRotate}
        autoRotateSpeed={0.55}
        target={[0, focusFloorOnly ? floorYMap[activeFloor] + 1 : explodedView ? 12 : 9.2, 0]}
      />

      {/* Exterior plaza ground plane */}
      <group position={[0, -0.25, 0]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[120, 120]} />
          <meshStandardMaterial color={isDark ? '#0a1220' : '#cbd5e1'} roughness={0.92} />
        </mesh>
        <gridHelper
          args={[80, 40, isDark ? '#1e3a4c' : '#94a3b8', isDark ? '#112032' : '#bcc9da']}
          position={[0, 0.02, 0]}
        />
        {/* Decorative campus trees */}
        {[
          [-19, -8],
          [-19.5, 6],
          [19.5, -7],
          [20, 7],
          [-6, 13.5],
          [9, 13.5],
        ].map(([x, z], idx) => (
          <group key={idx} position={[x, 0, z]}>
            <mesh position={[0, 1.1, 0]}>
              <cylinderGeometry args={[0.18, 0.28, 2.2, 7]} />
              <meshStandardMaterial color="#5c4033" />
            </mesh>
            <mesh position={[0, 2.8, 0]}>
              <dodecahedronGeometry args={[1.45, 1]} />
              <meshStandardMaterial color={isDark ? '#124034' : '#2f855a'} roughness={0.8} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Building Floors */}
      {building.floors.map((floor) => {
        if (!visibleFloors[floor.code]) return null;
        if (focusFloorOnly && floor.code !== activeFloor) return null;
        if (cutawayMode && floor.level > activeLevel) return null;

        const y = floorYMap[floor.code];
        const isCurrent = floor.code === activeFloor;
        const floorNodes = building.nodes.filter((n) => n.floorCode === floor.code);
        const floorHazards = hazards.filter((h) => h.active && h.floorCode === floor.code);
        const isRooftop = floor.code === 'R';
        const hasFloorFire = floorHazards.some((h) => h.type === 'fire');

        return (
          <group key={floor.id} position={[0, y, 0]}>
            {/* Floor slab */}
            <RoundedBox args={[floor.width + 0.8, 0.32, floor.depth + 0.8]} radius={0.08} smoothness={2} receiveShadow castShadow>
              <meshStandardMaterial
                color={isDark ? (isCurrent ? '#1e2c40' : '#141e2e') : isCurrent ? '#f1f5f9' : '#dbe4ef'}
                roughness={0.7}
                metalness={0.18}
              />
            </RoundedBox>

            {/* Glowing slab edge trim indicating active floor / hazard */}
            <mesh position={[0, -0.02, floor.depth / 2 + 0.42]}>
              <boxGeometry args={[floor.width + 0.8, 0.14, 0.08]} />
              <meshStandardMaterial
                color={isCurrent ? '#16e088' : hasFloorFire ? '#ef4444' : isDark ? '#334155' : '#94a3b8'}
                emissive={isCurrent ? '#16e088' : hasFloorFire ? '#ef4444' : '#000000'}
                emissiveIntensity={isCurrent ? 1.5 : hasFloorFire ? 1.2 : 0}
              />
            </mesh>
            <mesh position={[0, -0.02, -floor.depth / 2 - 0.42]}>
              <boxGeometry args={[floor.width + 0.8, 0.14, 0.08]} />
              <meshStandardMaterial
                color={isCurrent ? '#16e088' : hasFloorFire ? '#ef4444' : isDark ? '#334155' : '#94a3b8'}
                emissive={isCurrent ? '#16e088' : hasFloorFire ? '#ef4444' : '#000000'}
                emissiveIntensity={isCurrent ? 1.2 : 0}
              />
            </mesh>

            {/* Corner structural columns */}
            {!isRooftop &&
              [
                [-floor.width / 2, -floor.depth / 2],
                [floor.width / 2, -floor.depth / 2],
                [-floor.width / 2, floor.depth / 2],
                [floor.width / 2, floor.depth / 2],
                [-4.5, floor.depth / 2],
                [4.5, floor.depth / 2],
              ].map(([cx, cz], i) => (
                <mesh key={i} position={[cx, 1.75, cz]} castShadow>
                  <boxGeometry args={[0.42, 3.4, 0.42]} />
                  <meshStandardMaterial color={isDark ? '#273449' : '#94a3b8'} roughness={0.5} metalness={0.35} />
                </mesh>
              ))}

            {/* Semi-transparent glass facade walls (back & sides denser, front cutaway open) */}
            {!isRooftop && (
              <>
                <mesh position={[0, 1.65, -floor.depth / 2 - 0.15]}>
                  <boxGeometry args={[floor.width, 3.1, 0.1]} />
                  <meshStandardMaterial
                    color={isDark ? '#1e3a5f' : '#93c5fd'}
                    transparent
                    opacity={isDark ? 0.24 : 0.28}
                    depthWrite={false}
                  />
                </mesh>
                <mesh position={[-floor.width / 2 - 0.15, 1.65, 0]}>
                  <boxGeometry args={[0.1, 3.1, floor.depth]} />
                  <meshStandardMaterial
                    color={isDark ? '#1e3a5f' : '#93c5fd'}
                    transparent
                    opacity={isDark ? 0.2 : 0.22}
                    depthWrite={false}
                  />
                </mesh>
                <mesh position={[floor.width / 2 + 0.15, 1.65, 0]}>
                  <boxGeometry args={[0.1, 3.1, floor.depth]} />
                  <meshStandardMaterial
                    color={isDark ? '#1e3a5f' : '#93c5fd'}
                    transparent
                    opacity={isDark ? 0.18 : 0.2}
                    depthWrite={false}
                  />
                </mesh>
                {/* Low front glass parapet rail so interiors stay fully visible */}
                <mesh position={[0, 0.45, floor.depth / 2 + 0.15]}>
                  <boxGeometry args={[floor.width, 0.72, 0.08]} />
                  <meshStandardMaterial
                    color={isDark ? '#38bdf8' : '#0284c7'}
                    transparent
                    opacity={0.18}
                    depthWrite={false}
                  />
                </mesh>
              </>
            )}

            {/* Rooftop parapet & helipad/assembly zone */}
            {isRooftop && (
              <group position={[0, 0.22, 0]}>
                <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]}>
                  <ringGeometry args={[2.9, 3.4, 36]} />
                  <meshStandardMaterial color="#16e088" emissive="#10b981" emissiveIntensity={1.2} />
                </mesh>
                {/* Solar panel array */}
                {[0, 1, 2].map((r) => (
                  <mesh key={r} position={[8.5, 0.45, -5.6 + r * 1.7]} rotation={[-0.25, 0, 0]}>
                    <boxGeometry args={[5.8, 0.12, 1.2]} />
                    <meshStandardMaterial color="#0f2b4c" emissive="#0284c7" emissiveIntensity={0.25} metalness={0.6} roughness={0.2} />
                  </mesh>
                ))}
              </group>
            )}

            {/* Individual Room Volumes & Interactive Hit Targets */}
            {floorNodes.map((node) => {
              const nodeHazards = hazardByNode.get(node.id) ?? [];
              const hasFire = nodeHazards.some((h) => h.type === 'fire');
              const hasSmoke = nodeHazards.some((h) => h.type === 'smoke');
              const isBlocked = nodeHazards.some(
                (h) => h.type === 'blocked_staircase' || h.type === 'blocked_path'
              );
              const isFault = nodeHazards.some((h) => h.type === 'sensor_failure');
              const isSelected = inspectedNodeId === node.id;
              const isStart = startNodeId === node.id;
              const isStair = node.type === 'staircase';
              const isElev = node.type === 'elevator';
              const isExitNode = Boolean(node.isExit);

              const baseColor = hasFire
                ? '#7f1d1d'
                : hasSmoke
                  ? '#334155'
                  : isSelected
                    ? '#0ea5e9'
                    : getRoomColor(node.type, isDark);

              return (
                <group
                  key={node.id}
                  position={[node.x, 0.18, node.z]}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectNode?.(node);
                  }}
                >
                  {/* Room floor pad */}
                  <mesh receiveShadow>
                    <boxGeometry args={[Math.max(1.8, node.width - 0.35), 0.14, Math.max(1.8, node.depth - 0.35)]} />
                    <meshStandardMaterial
                      color={baseColor}
                      emissive={
                        hasFire
                          ? '#ef4444'
                          : isExitNode
                            ? '#10b981'
                            : isSelected
                              ? '#0284c7'
                              : isStart
                                ? '#06b6d4'
                                : '#000000'
                      }
                      emissiveIntensity={hasFire ? 0.85 : isExitNode ? 0.75 : isSelected ? 0.55 : isStart ? 0.45 : 0}
                      roughness={0.62}
                    />
                  </mesh>

                  {/* Low architectural room divider walls */}
                  {!isRooftop && !isExitNode && node.type !== 'corridor' && (
                    <mesh position={[0, 0.92, -node.depth / 2 + 0.2]}>
                      <boxGeometry args={[node.width - 0.4, 1.55, 0.12]} />
                      <meshStandardMaterial
                        color={isDark ? '#1e293b' : '#cbd5e1'}
                        transparent
                        opacity={0.5}
                      />
                    </mesh>
                  )}

                  {/* Subtle warm interior desk/glow hints for realism */}
                  {(node.type === 'classroom' || node.type === 'lab' || node.type === 'conference') && !hasFire && (
                    <group position={[0, 0.25, 0]}>
                      <mesh position={[0, 0.22, 0]}>
                        <boxGeometry args={[node.width * 0.42, 0.35, node.depth * 0.32]} />
                        <meshStandardMaterial color={isDark ? '#3a4a5e' : '#94a3b8'} />
                      </mesh>
                      {isCurrent && (
                        <pointLight
                          position={[0, 1.8, 0]}
                          color="#fde68a"
                          intensity={1.6}
                          distance={6.5}
                          decay={2}
                        />
                      )}
                    </group>
                  )}

                  {/* Staircase stepped core */}
                  {isStair && !isRooftop && (
                    <StaircaseGeometry
                      position={[0, 0.1, 0]}
                      height={explodedView ? 5.6 : 3.45}
                      isBlocked={isBlocked}
                      color={isDark ? '#2dd4bf' : '#10b981'}
                    />
                  )}

                  {/* Elevator core (red lock indicator when emergency is active) */}
                  {isElev && !isRooftop && (
                    <group position={[0, 1.5, 0]}>
                      <mesh>
                        <boxGeometry args={[2.1, 2.9, 2.1]} />
                        <meshStandardMaterial
                          color={emergencyOn ? '#451a1a' : isDark ? '#334155' : '#cbd5e1'}
                          emissive={emergencyOn ? '#dc2626' : '#000000'}
                          emissiveIntensity={emergencyOn ? 0.55 : 0}
                          transparent
                          opacity={0.72}
                        />
                      </mesh>
                    </group>
                  )}

                  {/* Glowing green EXIT beacon sign */}
                  {isExitNode && (
                    <group position={[0, 1.5, 0]}>
                      <mesh>
                        <boxGeometry args={[2.1, 0.85, 0.25]} />
                        <meshStandardMaterial color="#16e088" emissive="#16e088" emissiveIntensity={2.1} />
                      </mesh>
                      <pointLight color="#16e088" intensity={4} distance={7} decay={2} />
                      {showLabels && (
                        <Html position={[0, 1.05, 0]} center distanceFactor={28}>
                          <div className="pointer-events-none whitespace-nowrap rounded-md border border-emerald-400/60 bg-emerald-950/90 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-300 shadow-lg">
                            EXIT · {node.shortLabel ?? node.name}
                          </div>
                        </Html>
                      )}
                    </group>
                  )}

                  {/* Start / Occupant location cyan pin */}
                  {isStart && (
                    <group position={[0, 0.2, 0]}>
                      <PulsingBeacon position={[0, 0.08, 0]} color="#22d3ee" radius={1.35} />
                      <mesh position={[0, 0.9, 0]}>
                        <sphereGeometry args={[0.38, 16, 16]} />
                        <meshStandardMaterial color="#22d3ee" emissive="#06b6d4" emissiveIntensity={2} />
                      </mesh>
                    </group>
                  )}

                  {/* Hazard Effects */}
                  {hasFire && (
                    <>
                      <AnimatedFire position={[0, 0.1, 0]} intensity={1.15} />
                      <AnimatedSmoke position={[0, 1.4, 0]} dense />
                      <PulsingBeacon position={[0, 0.22, 0]} color="#ef4444" radius={2.3} />
                    </>
                  )}
                  {!hasFire && hasSmoke && (
                    <>
                      <AnimatedSmoke position={[0, 0.35, 0]} />
                      <PulsingBeacon position={[0, 0.22, 0]} color="#f59e0b" radius={1.8} />
                    </>
                  )}
                  {isFault && (
                    <PulsingBeacon position={[0, 0.35, 0]} color="#fbbf24" radius={1.6} />
                  )}

                  {/* Optional compact HTML callout for critical hazards */}
                  {showLabels && hasFire && (
                    <Html position={[0, 3.2, 0]} center distanceFactor={32}>
                      <div className="pointer-events-none whitespace-nowrap rounded-lg border border-red-400/70 bg-red-950/90 px-2.5 py-1 text-[11px] font-semibold text-red-100 shadow-fire-glow">
                        Fire · {node.name}
                      </div>
                    </Html>
                  )}
                </group>
              );
            })}

            {/* Subtle floor code floating pill on left edge */}
            <Html position={[-floor.width / 2 - 2.1, 0.6, floor.depth / 2]} center distanceFactor={38}>
              <div
                className={`pointer-events-none rounded-md border px-2 py-0.5 font-mono text-[10px] font-bold ${
                  isCurrent
                    ? 'border-emerald-400 bg-emerald-500/20 text-emerald-300'
                    : hasFloorFire
                      ? 'border-red-400/70 bg-red-500/20 text-red-300'
                      : 'border-white/15 bg-slate-900/75 text-slate-300'
                }`}
              >
                {floor.code}
              </div>
            </Html>
          </group>
        );
      })}

      {/* Routes Layer */}
      {showAllRoutes &&
        routes
          .filter((r) => r.id !== displayedRoute?.id)
          .map((r) => {
            const color =
              r.category === 'alternative'
                ? '#0ea5e9'
                : r.category === 'longer'
                  ? '#f59e0b'
                  : r.category === 'blocked'
                    ? '#ef4444'
                    : '#16e088';
            return (
              <AnimatedRouteTube
                key={r.id}
                points={toRouteVectors(r, r.category === 'blocked' ? 0.62 : 0.45)}
                color={color}
                emissive={color}
                radius={r.category === 'blocked' ? 0.14 : 0.17}
                opacity={r.category === 'blocked' ? 0.52 : 0.72}
              />
            );
          })}

      {/* Primary Displayed Safe Route */}
      {displayedRoute && displayedRoute.nodes.length >= 2 && (
        <AnimatedRouteTube
          points={toRouteVectors(displayedRoute, 0.52)}
          color={displayedRoute.category === 'blocked' ? '#ef4444' : '#16e088'}
          emissive={displayedRoute.category === 'blocked' ? '#ef4444' : '#16e088'}
          radius={0.28}
          animatedPeople={displayedRoute.category !== 'blocked'}
        />
      )}

      <ContactShadows position={[0, -0.22, 0]} opacity={isDark ? 0.6 : 0.35} scale={54} blur={2.4} far={25} />
    </>
  );
}

export function BuildingScene3D(props: BuildingScene3DProps) {
  const { theme } = useTheme();
  const isDark = props.forceDark ?? theme === 'dark';

  const fallbackUI = (
    <div
      className={`flex items-center justify-center rounded-2xl border border-slate-200 bg-slate-100 p-6 text-center text-sm text-slate-600 dark:border-white/10 dark:bg-[#08101c] dark:text-slate-300 ${
        props.heightClassName ?? 'h-[480px]'
      }`}
    >
      <div>
        <p className="font-semibold text-slate-900 dark:text-white">
          Interactive 3D viewport unavailable on this device
        </p>
        <p className="mt-1 text-xs opacity-80">
          Switch to the 2D Floorplan view to continue exploring rooms, hazards, and evacuation routes.
        </p>
      </div>
    </div>
  );

  return (
    <div className={`relative w-full overflow-hidden rounded-2xl ${props.heightClassName ?? 'h-[480px]'}`}>
      <CanvasErrorBoundary fallback={fallbackUI}>
        <Suspense fallback={fallbackUI}>
          <Canvas
            shadows
            dpr={[1, 2]}
            camera={{ position: [28, 22, 31], fov: 40, near: 0.1, far: 180 }}
            gl={{ antialias: true, powerPreference: 'high-performance' }}
          >
            <BuildingInner {...props} isDark={isDark} />
          </Canvas>
        </Suspense>
      </CanvasErrorBoundary>
    </div>
  );
}

