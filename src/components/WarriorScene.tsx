import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Lightformer, OrbitControls, ContactShadows } from "@react-three/drei";
import { useMemo, useRef, useState, useEffect } from "react";
import * as THREE from "three";

function pixelTexture(base: string, vary: string[], size = 16) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d")!;
  g.fillStyle = base;
  g.fillRect(0, 0, size, size);
  for (let i = 0; i < size * size * 0.5; i++) {
    g.fillStyle = vary[Math.floor(Math.random() * vary.length)] ?? base;
    g.fillRect(Math.floor(Math.random() * size), Math.floor(Math.random() * size), 1, 1);
  }
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.NearestFilter;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function Box({ p, s, m }: { p: [number, number, number]; s: [number, number, number]; m: THREE.Material }) {
  return (
    <mesh position={p} material={m} castShadow receiveShadow>
      <boxGeometry args={s} />
    </mesh>
  );
}

type Mode = "Idle" | "Walk" | "Run" | "Attack";
const WALK_SPEED = 1.2, RUN_SPEED = 3.2, PATH_R = 3.5;

function Warrior({ mode }: { mode: Mode }) {
  const root = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const armR = useRef<THREE.Group>(null);
  const armL = useRef<THREE.Group>(null);
  const legR = useRef<THREE.Group>(null);
  const legL = useRef<THREE.Group>(null);
  const st = useRef({ phase: 0, angle: 0, atk: 0 });
  const mats = useMemo(() => {
    const silver = new THREE.MeshStandardMaterial({ map: pixelTexture("#c9ced6", ["#b3b9c3", "#dfe3e8", "#a7adb8"]), metalness: 0.45, roughness: 0.35 });
    const dark = new THREE.MeshStandardMaterial({ map: pixelTexture("#8d939e", ["#7a808b", "#9aa0aa"]), metalness: 0.45, roughness: 0.45 });
    const visor = new THREE.MeshStandardMaterial({ color: "#1b1d22", roughness: 0.6 });
    const blade = new THREE.MeshStandardMaterial({ color: "#e8f0f8", metalness: 0.5, roughness: 0.2 });
    const edge = new THREE.MeshStandardMaterial({ color: "#9fb3c8", metalness: 0.6, roughness: 0.2 });
    const gold = new THREE.MeshStandardMaterial({ color: "#c9a23a", metalness: 0.7, roughness: 0.3 });
    const grip = new THREE.MeshStandardMaterial({ color: "#5a3a22", roughness: 0.9 });
    const cloth = new THREE.MeshStandardMaterial({ map: pixelTexture("#8e1f1f", ["#7a1717", "#a32a2a"]), roughness: 0.9 });
    const gem = new THREE.MeshStandardMaterial({ color: "#2f7fd8", emissive: "#123a66", roughness: 0.2 });
    return { silver, dark, visor, blade, edge, gold, grip, cloth, gem };
  }, []);
  useFrame(({ clock }, d) => {
    const dt = Math.min(d, 0.05), t = clock.elapsedTime, s = st.current;
    const speed = mode === "Walk" ? WALK_SPEED : mode === "Run" ? RUN_SPEED : 0;
    const cadence = mode === "Run" ? 11 : 6;
    if (speed > 0) { s.phase += dt * cadence; s.angle += (speed / PATH_R) * dt; }
    if (mode === "Attack") s.atk = (s.atk + dt * 1.6) % 1; else s.atk = 0;
    const swing = speed > 0 ? Math.sin(s.phase) * (mode === "Run" ? 1.0 : 0.55) : 0;
    if (root.current) {
      if (speed > 0) { root.current.position.set(Math.cos(s.angle) * PATH_R, 0, Math.sin(s.angle) * PATH_R); root.current.rotation.y = -s.angle; }
    }
    if (body.current) {
      body.current.position.y = speed > 0 ? Math.abs(Math.sin(s.phase)) * (mode === "Run" ? 0.12 : 0.05) : Math.sin(t * 2) * 0.02;
      body.current.rotation.x = mode === "Run" ? 0.18 : 0;
    }
    legL.current && (legL.current.rotation.x = swing);
    legR.current && (legR.current.rotation.x = -swing);
    armL.current && (armL.current.rotation.x = -swing * 0.8);
    if (armR.current) {
      if (mode === "Attack") {
        const a = s.atk;
        // wind up over head, then slash down
        const x = a < 0.45 ? -0.6 - (a / 0.45) * 2.2 : a < 0.65 ? -2.8 + ((a - 0.45) / 0.2) * 3.2 : 0.4 - ((a - 0.65) / 0.35) * 1.0;
        armR.current.rotation.x = x;
        armR.current.rotation.z = 0.15;
      } else {
        armR.current.rotation.x = -0.6 + swing * 0.5 + (speed ? 0 : Math.sin(t * 1.5) * 0.05);
        armR.current.rotation.z = 0;
      }
    }
  });
  const u = 1 / 8;
  const leg = (r: React.RefObject<THREE.Group | null>, x: number) => (
    <group ref={r} position={[x * u, 12 * u, 0]}>
      <Box p={[0, -6 * u, 0]} s={[4 * u, 12 * u, 4 * u]} m={mats.silver} />
      <Box p={[0, -5 * u, 0]} s={[4.4 * u, 1.5 * u, 4.4 * u]} m={mats.dark} />
      <Box p={[0, -5 * u, 2.25 * u]} s={[2 * u, 2 * u, 0.4 * u]} m={mats.gold} />
      <Box p={[0, -11 * u, 0.4 * u]} s={[4.4 * u, 2 * u, 5 * u]} m={mats.dark} />
      <Box p={[0, -2 * u, 0]} s={[4.3 * u, 1 * u, 4.3 * u]} m={mats.dark} />
    </group>
  );
  return (
    <group ref={root}>
      <group ref={body}>
        {leg(legL, -2)}
        {leg(legR, 2)}
        {/* torso */}
        <Box p={[0, 18 * u, 0]} s={[8 * u, 12 * u, 4 * u]} m={mats.silver} />
        <Box p={[0, 19.5 * u, 2.15 * u]} s={[6 * u, 7 * u, 0.5 * u]} m={mats.dark} />
        <Box p={[0, 20 * u, 2.45 * u]} s={[1 * u, 5 * u, 0.3 * u]} m={mats.gold} />
        <Box p={[0, 21 * u, 2.45 * u]} s={[4 * u, 1 * u, 0.3 * u]} m={mats.gold} />
        <Box p={[0, 13.5 * u, 0]} s={[8.6 * u, 1.6 * u, 4.6 * u]} m={mats.grip} />
        <Box p={[0, 13.5 * u, 2.35 * u]} s={[1.8 * u, 1.8 * u, 0.4 * u]} m={mats.gold} />
        <Box p={[0, 11.5 * u, 2.1 * u]} s={[4 * u, 3 * u, 0.4 * u]} m={mats.cloth} />
        {/* cape */}
        <Box p={[0, 17 * u, -2.3 * u]} s={[7.5 * u, 13 * u, 0.4 * u]} m={mats.cloth} />
        {/* left arm */}
        <group ref={armL} position={[-6 * u, 23 * u, 0]}>
          <Box p={[0, -5 * u, 0]} s={[4 * u, 12 * u, 4 * u]} m={mats.silver} />
          <Box p={[-0.3 * u, 0, 0]} s={[5.2 * u, 3.4 * u, 5.2 * u]} m={mats.dark} />
          <Box p={[-0.5 * u, 1.5 * u, 0]} s={[4.6 * u, 1 * u, 4.6 * u]} m={mats.gold} />
          <Box p={[0, -9.5 * u, 0]} s={[4.5 * u, 3 * u, 4.5 * u]} m={mats.dark} />
        </group>
        {/* right arm + sword held in fist */}
        <group ref={armR} position={[6 * u, 23 * u, 0]}>
          <Box p={[0, -5 * u, 0]} s={[4 * u, 12 * u, 4 * u]} m={mats.silver} />
          <Box p={[0.3 * u, 0, 0]} s={[5.2 * u, 3.4 * u, 5.2 * u]} m={mats.dark} />
          <Box p={[0.5 * u, 1.5 * u, 0]} s={[4.6 * u, 1 * u, 4.6 * u]} m={mats.gold} />
          <Box p={[0, -9.5 * u, 0]} s={[4.5 * u, 3 * u, 4.5 * u]} m={mats.dark} />
          {/* grip runs through the fist; blade points forward out of the hand */}
          <group position={[0, -10 * u, 0]} rotation={[Math.PI / 2 + 0.35, 0, 0]}>
            <Box p={[0, 0, 0]} s={[1.2 * u, 5 * u, 1.2 * u]} m={mats.grip} />
            <Box p={[0, -3 * u, 0]} s={[1.8 * u, 1.4 * u, 1.8 * u]} m={mats.gold} />
            <Box p={[0, 3 * u, 0]} s={[1 * u, 1 * u, 1 * u]} m={mats.gem} />
            <Box p={[0, 3 * u, 0]} s={[7 * u, 1.2 * u, 1.4 * u]} m={mats.gold} />
            <Box p={[0, 11.5 * u, 0]} s={[2.2 * u, 16 * u, 0.5 * u]} m={mats.blade} />
            <Box p={[0, 11.5 * u, 0]} s={[0.6 * u, 15 * u, 0.6 * u]} m={mats.edge} />
            <Box p={[0, 20 * u, 0]} s={[1.2 * u, 1.5 * u, 0.5 * u]} m={mats.blade} />
          </group>
        </group>
        {/* helmet */}
        <Box p={[0, 28 * u, 0]} s={[8 * u, 8 * u, 8 * u]} m={mats.silver} />
        <Box p={[0, 28.5 * u, 4.05 * u]} s={[6 * u, 1.2 * u, 0.2 * u]} m={mats.visor} />
        <Box p={[0, 26.5 * u, 4.05 * u]} s={[1 * u, 3 * u, 0.2 * u]} m={mats.visor} />
        <Box p={[0, 25 * u, 0]} s={[8.6 * u, 2 * u, 8.6 * u]} m={mats.dark} />
        <Box p={[0, 30.5 * u, 4.2 * u]} s={[8.2 * u, 0.8 * u, 0.3 * u]} m={mats.gold} />
        <Box p={[0, 32.5 * u, 0]} s={[1.5 * u, 1 * u, 8.4 * u]} m={mats.dark} />
        <Box p={[0, 34 * u, -1 * u]} s={[1.2 * u, 2.5 * u, 7 * u]} m={mats.cloth} />
        <Box p={[0, 33.5 * u, -4.5 * u]} s={[1.2 * u, 4 * u, 1.5 * u]} m={mats.cloth} />
      </group>
    </group>
  );
}

function Ground() {
  const [top, side] = useMemo(() => {
    const top = pixelTexture("#5d9b3a", ["#4f8a30", "#6aab44", "#77b84d"]);
    const side = pixelTexture("#7a5634", ["#6b4a2c", "#866040", "#5d9b3a"]);
    return [top, side];
  }, []);
  const mats = useMemo(() => {
    const grass = new THREE.MeshStandardMaterial({ map: top, roughness: 1 });
    const dirt = new THREE.MeshStandardMaterial({ map: side, roughness: 1 });
    return [dirt, dirt, grass, dirt, dirt, dirt];
  }, [top, side]);
  const blocks = useMemo(() => {
    const out: [number, number][] = [];
    const R = 7;
    for (let x = -R; x <= R; x++) for (let z = -R; z <= R; z++) if (x * x + z * z <= R * R) out.push([x, z]);
    return out;
  }, []);
  return (
    <group>
      {blocks.map(([x, z]) => (
        <mesh key={`${x},${z}`} position={[x, -0.5, z]} material={mats} receiveShadow castShadow>
          <boxGeometry args={[1, 1, 1]} />
        </mesh>
      ))}
    </group>
  );
}

function Ready({ onReady }: { onReady: () => void }) {
  const done = useRef(false);
  useFrame(() => {
    if (!done.current) { done.current = true; onReady(); }
  });
  return null;
}

export default function WarriorScene() {
  const [ready, setReady] = useState(false);
  const [mode, setMode] = useState<Mode>("Idle");
  useEffect(() => { document.title = "Silver Warrior"; }, []);
  return (
    <div className="relative h-screen w-screen" style={{ background: "linear-gradient(#8ec5ee, #d9eefc)" }} data-scene-ready={ready ? "" : undefined}>
      <Canvas shadows camera={{ position: [7, 6, 10], fov: 45 }}>
        <hemisphereLight args={["#cfe8ff", "#4a6b2a", 0.6]} />
        <directionalLight position={[6, 10, 5]} intensity={2.2} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-8} shadow-camera-right={8} shadow-camera-top={8} shadow-camera-bottom={-8} />
        <Environment>
          <Lightformer intensity={4} position={[0, 5, 0]} scale={[10, 10, 1]} />
          <Lightformer intensity={1} color="#bcd" position={[-5, 1, -1]} rotation-y={Math.PI / 2} scale={[20, 1, 1]} />
        </Environment>
        <Ground />
        <Warrior mode={mode} />
        <ContactShadows position={[0, 0.01, 0]} opacity={0.4} scale={6} blur={2} />
        <OrbitControls target={[0, 2, 0]} enablePan={false} minDistance={3} maxDistance={14} maxPolarAngle={Math.PI / 2.1} />
        <Ready onReady={() => setReady(true)} />
      </Canvas>
      <div className="pointer-events-none absolute inset-x-0 bottom-6 flex justify-center px-3">
        <div className="pointer-events-auto grid grid-cols-4 gap-2 rounded-lg bg-black/45 p-2 backdrop-blur-sm">
          {(["Idle", "Walk", "Run", "Attack"] as Mode[]).map((m) => (
            <button key={m} onClick={() => setMode(m)} className={`rounded-md px-3 py-2 font-mono text-sm font-bold uppercase tracking-wide ${mode === m ? "bg-white text-black" : "bg-white/15 text-white"}`}>
              {m}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
