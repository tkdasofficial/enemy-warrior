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

function Warrior() {
  const root = useRef<THREE.Group>(null);
  const armR = useRef<THREE.Group>(null);
  const mats = useMemo(() => {
    const silver = new THREE.MeshStandardMaterial({ map: pixelTexture("#c9ced6", ["#b3b9c3", "#dfe3e8", "#a7adb8"]), metalness: 0.45, roughness: 0.35 });
    const dark = new THREE.MeshStandardMaterial({ map: pixelTexture("#8d939e", ["#7a808b", "#9aa0aa"]), metalness: 0.45, roughness: 0.45 });
    const visor = new THREE.MeshStandardMaterial({ color: "#1b1d22", roughness: 0.6 });
    const blade = new THREE.MeshStandardMaterial({ color: "#e8f0f8", metalness: 0.5, roughness: 0.2 });
    const gold = new THREE.MeshStandardMaterial({ color: "#c9a23a", metalness: 0.9, roughness: 0.3 });
    const grip = new THREE.MeshStandardMaterial({ color: "#5a3a22", roughness: 0.9 });
    return { silver, dark, visor, blade, gold, grip };
  }, []);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (root.current) root.current.position.y = Math.sin(t * 2) * 0.03;
    if (armR.current) armR.current.rotation.x = -0.5 + Math.sin(t * 1.5) * 0.08;
  });
  const u = 1 / 8; // one Minecraft "pixel"
  return (
    <group ref={root}>
      {/* legs */}
      <Box p={[-2 * u, 6 * u, 0]} s={[4 * u, 12 * u, 4 * u]} m={mats.silver} />
      <Box p={[2 * u, 6 * u, 0]} s={[4 * u, 12 * u, 4 * u]} m={mats.silver} />
      <Box p={[-2 * u, 1 * u, 0.3 * u]} s={[4.3 * u, 2 * u, 4.8 * u]} m={mats.dark} />
      <Box p={[2 * u, 1 * u, 0.3 * u]} s={[4.3 * u, 2 * u, 4.8 * u]} m={mats.dark} />
      <Box p={[-2 * u, 7 * u, 0]} s={[4.4 * u, 1.5 * u, 4.4 * u]} m={mats.dark} />
      <Box p={[2 * u, 7 * u, 0]} s={[4.4 * u, 1.5 * u, 4.4 * u]} m={mats.dark} />
      {/* torso */}
      <Box p={[0, 18 * u, 0]} s={[8 * u, 12 * u, 4 * u]} m={mats.silver} />
      <Box p={[0, 13 * u, 0]} s={[8.4 * u, 1.5 * u, 4.4 * u]} m={mats.dark} />
      <Box p={[0, 19 * u, 2.1 * u]} s={[4 * u, 6 * u, 0.4 * u]} m={mats.dark} />
      {/* left arm */}
      <Box p={[-6 * u, 18 * u, 0]} s={[4 * u, 12 * u, 4 * u]} m={mats.silver} />
      <Box p={[-6 * u, 23 * u, 0]} s={[5 * u, 3 * u, 5 * u]} m={mats.dark} />
      {/* right arm + sword */}
      <group ref={armR} position={[6 * u, 23 * u, 0]}>
        <Box p={[0, -5 * u, 0]} s={[4 * u, 12 * u, 4 * u]} m={mats.silver} />
        <Box p={[0, 0, 0]} s={[5 * u, 3 * u, 5 * u]} m={mats.dark} />
        <group position={[0, -10 * u, 1 * u]} rotation={[Math.PI / 2, 0, 0]}>
          <Box p={[0, -1 * u, 0]} s={[1.2 * u, 4 * u, 1.2 * u]} m={mats.grip} />
          <Box p={[0, -3.5 * u, 0]} s={[1.8 * u, 1.5 * u, 1.8 * u]} m={mats.gold} />
          <Box p={[0, 1.5 * u, 0]} s={[6 * u, 1.2 * u, 1.5 * u]} m={mats.gold} />
          <Box p={[0, 10 * u, 0]} s={[2 * u, 16 * u, 0.6 * u]} m={mats.blade} />
          <Box p={[0, 18.5 * u, 0]} s={[1 * u, 1.5 * u, 0.6 * u]} m={mats.blade} />
        </group>
      </group>
      {/* head / helmet */}
      <Box p={[0, 28 * u, 0]} s={[8 * u, 8 * u, 8 * u]} m={mats.silver} />
      <Box p={[0, 28.5 * u, 4.05 * u]} s={[6 * u, 1.2 * u, 0.2 * u]} m={mats.visor} />
      <Box p={[0, 26.5 * u, 4.05 * u]} s={[1 * u, 3 * u, 0.2 * u]} m={mats.visor} />
      <Box p={[0, 32.5 * u, 0]} s={[1.5 * u, 1 * u, 8.4 * u]} m={mats.dark} />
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
  useEffect(() => { document.title = "Silver Warrior"; }, []);
  return (
    <div className="h-screen w-screen" style={{ background: "linear-gradient(#8ec5ee, #d9eefc)" }} data-scene-ready={ready ? "" : undefined}>
      <Canvas shadows camera={{ position: [4, 3.5, 6], fov: 45 }}>
        <hemisphereLight args={["#cfe8ff", "#4a6b2a", 0.6]} />
        <directionalLight position={[6, 10, 5]} intensity={2.2} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-8} shadow-camera-right={8} shadow-camera-top={8} shadow-camera-bottom={-8} />
        <Environment>
          <Lightformer intensity={4} position={[0, 5, 0]} scale={[10, 10, 1]} />
          <Lightformer intensity={1} color="#bcd" position={[-5, 1, -1]} rotation-y={Math.PI / 2} scale={[20, 1, 1]} />
        </Environment>
        <Ground />
        <Warrior />
        <ContactShadows position={[0, 0.01, 0]} opacity={0.4} scale={6} blur={2} />
        <OrbitControls target={[0, 2, 0]} enablePan={false} minDistance={3} maxDistance={14} maxPolarAngle={Math.PI / 2.1} />
        <Ready onReady={() => setReady(true)} />
      </Canvas>
    </div>
  );
}
