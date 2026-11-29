import { useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { Pose } from "./animations";

export function pixelTexture(base: string, vary: string[], size = 16) {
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

export function Box({ p, s, m }: { p: [number, number, number]; s: [number, number, number]; m: THREE.Material }) {
  return (
    <mesh position={p} material={m} castShadow receiveShadow>
      <boxGeometry args={s} />
    </mesh>
  );
}

const u = 1 / 8; // one Minecraft "pixel"

function useMats() {
  return useMemo(() => ({
    silver: new THREE.MeshStandardMaterial({ map: pixelTexture("#c9ced6", ["#b3b9c3", "#dfe3e8", "#a7adb8"]), metalness: 0.45, roughness: 0.35 }),
    dark: new THREE.MeshStandardMaterial({ map: pixelTexture("#8d939e", ["#7a808b", "#9aa0aa"]), metalness: 0.45, roughness: 0.45 }),
    visor: new THREE.MeshStandardMaterial({ color: "#1b1d22", roughness: 0.6 }),
    blade: new THREE.MeshStandardMaterial({ color: "#e8f0f8", metalness: 0.5, roughness: 0.2 }),
    edge: new THREE.MeshStandardMaterial({ color: "#9fb3c8", metalness: 0.6, roughness: 0.2 }),
    gold: new THREE.MeshStandardMaterial({ color: "#c9a23a", metalness: 0.7, roughness: 0.3 }),
    grip: new THREE.MeshStandardMaterial({ color: "#5a3a22", roughness: 0.9 }),
    cloth: new THREE.MeshStandardMaterial({ map: pixelTexture("#8e1f1f", ["#7a1717", "#a32a2a"]), roughness: 0.9 }),
    gem: new THREE.MeshStandardMaterial({ color: "#2f7fd8", emissive: "#123a66", roughness: 0.2 }),
  }), []);
}
type Mats = ReturnType<typeof useMats>;

/** Attachable sword. Origin = centre of the (two-hand) grip; blade runs along +Y, edges face ±Z. */
export const GRIP_TOP = 1.8 * u; // where the sword hand closes (socket offset)
export const GRIP_LOW = -2.2 * u; // where the off hand closes
export function Sword({ m }: { m: Mats }) {
  return (
    <group>
      <Box p={[0, 0, 0]} s={[1.2 * u, 8 * u, 1.2 * u]} m={m.grip} />
      <Box p={[0, -4.6 * u, 0]} s={[1.8 * u, 1.4 * u, 1.8 * u]} m={m.gold} />
      <Box p={[0, 4.6 * u, 0]} s={[7 * u, 1.2 * u, 1.4 * u]} m={m.gold} />
      <Box p={[0, 4.6 * u, 0.75 * u]} s={[1 * u, 1 * u, 0.2 * u]} m={m.gem} />
      <Box p={[0, 13.2 * u, 0]} s={[0.5 * u, 16 * u, 2.2 * u]} m={m.blade} />
      <Box p={[0, 13.2 * u, 0]} s={[0.6 * u, 15 * u, 0.6 * u]} m={m.edge} />
      <Box p={[0, 21.7 * u, 0]} s={[0.5 * u, 1.5 * u, 1.2 * u]} m={m.blade} />
    </group>
  );
}

const _t = new THREE.Vector3(), _s = new THREE.Vector3(), _q = new THREE.Quaternion(), _down = new THREE.Vector3(0, -1, 0);
const _e = new THREE.Vector3(), _pole = new THREE.Vector3();
export const SHOULDER_Y = 11 * u;
export const UPPER_ARM = 5 * u; // shoulder pivot -> elbow pivot
export const FOREARM = 5 * u; // elbow pivot -> fist centre
export const THIGH = 6 * u; // hip pivot -> knee pivot
const OFF_SHOULDER = new THREE.Vector3(-6 * u, SHOULDER_Y, 0);
const OFF_POLE = new THREE.Vector3(-1, -0.7, -0.4).normalize(); // elbow points out/down/back

/** Blocky Enemy. Reads poseRef every frame; knows nothing about which clip is playing. */
export function EnemyModel({ poseRef }: { poseRef: RefObject<Pose> }) {
  const m = useMats();
  const root = useRef<THREE.Group>(null), hips = useRef<THREE.Group>(null), head = useRef<THREE.Group>(null);
  const armL = useRef<THREE.Group>(null), armR = useRef<THREE.Group>(null);
  const foreL = useRef<THREE.Group>(null), foreR = useRef<THREE.Group>(null);
  const legL = useRef<THREE.Group>(null), legR = useRef<THREE.Group>(null);
  const shinL = useRef<THREE.Group>(null), shinR = useRef<THREE.Group>(null), cape = useRef<THREE.Group>(null);
  const handSocket = useRef<THREE.Group>(null), backSword = useRef<THREE.Group>(null), groundSword = useRef<THREE.Group>(null);

  useFrame(() => {
    const p = poseRef.current;
    if (!p || !root.current || !hips.current || !head.current || !armL.current || !armR.current || !legL.current || !legR.current) return;
    if (!foreL.current || !foreR.current || !shinL.current || !shinR.current) return;
    foreL.current.rotation.set(p.elbowL, 0, 0);
    foreR.current.rotation.set(p.elbowR, 0, 0);
    shinL.current.rotation.x = p.kneeL;
    shinR.current.rotation.x = p.kneeR;
    legL.current.position.y = 12 * u + p.hipsY;
    legR.current.position.y = 12 * u + p.hipsY;
    if (cape.current) cape.current.rotation.x = p.cape;
    root.current.position.y = p.rootY;
    root.current.rotation.x = p.rootRx;
    hips.current.position.y = 12 * u + p.hipsY;
    hips.current.rotation.set(p.hipsRx, p.hipsRy, 0);
    head.current.rotation.set(p.headRx, p.headRy, 0);
    armL.current.rotation.set(p.armLRx, p.armLRy, p.armLRz);
    armR.current.rotation.set(p.armRRx, p.armRRy, p.armRRz);
    legL.current.rotation.x = p.legLRx;
    legR.current.rotation.x = p.legRRx;
    if (handSocket.current) {
      handSocket.current.visible = p.socket === "hand";
      handSocket.current.rotation.set(p.swordRx, 0, p.swordRz);
    }
    // Two-handed grip: aim the off arm so its fist lands on the lower grip.
    if (p.socket === "hand" && p.twoHand > 0.001 && handSocket.current) {
      root.current.updateMatrixWorld(true);
      _t.set(0, GRIP_LOW - GRIP_TOP, 0);
      handSocket.current.localToWorld(_t);
      hips.current.worldToLocal(_t);
      // two-bone IK (shoulder -> elbow -> fist), elbow bent toward OFF_POLE
      _s.copy(_t).sub(OFF_SHOULDER);
      const d = Math.min(_s.length(), (UPPER_ARM + FOREARM) * 0.999);
      _s.normalize();
      const along = (d * d + UPPER_ARM * UPPER_ARM - FOREARM * FOREARM) / (2 * d);
      const side = Math.sqrt(Math.max(UPPER_ARM * UPPER_ARM - along * along, 0));
      _pole.copy(OFF_POLE).addScaledVector(_s, -OFF_POLE.dot(_s)).normalize();
      _e.copy(OFF_SHOULDER).addScaledVector(_s, along).addScaledVector(_pole, side);
      const w = Math.min(p.twoHand, 1);
      _q.setFromUnitVectors(_down, _e.clone().sub(OFF_SHOULDER).normalize());
      armL.current.quaternion.slerp(_q, w);
      armL.current.updateMatrixWorld(true);
      // forearm: aim from elbow at the grip, in upper-arm space
      hips.current.localToWorld(_t);
      armL.current.worldToLocal(_t);
      _t.y += UPPER_ARM;
      _q.setFromUnitVectors(_down, _t.normalize());
      foreL.current.quaternion.slerp(_q, w);
    }
    if (backSword.current) backSword.current.visible = p.socket === "back";
    if (groundSword.current) groundSword.current.visible = p.socket === "ground";
  });

  const leg = (r: RefObject<THREE.Group | null>, shin: RefObject<THREE.Group | null>, x: number) => (
    <group ref={r} position={[x * u, 12 * u, 0]}>
      <Box p={[0, -3 * u, 0]} s={[4 * u, 6 * u, 4 * u]} m={m.silver} />
      <Box p={[0, -1 * u, 0]} s={[4.3 * u, 1 * u, 4.3 * u]} m={m.dark} />
      <group ref={shin} position={[0, -THIGH, 0]}>
        <Box p={[0, -3 * u, 0]} s={[3.9 * u, 6 * u, 3.9 * u]} m={m.silver} />
        <Box p={[0, 0, 0]} s={[4.4 * u, 1.6 * u, 4.4 * u]} m={m.dark} />
        <Box p={[0, 0, 2.25 * u]} s={[2 * u, 2 * u, 0.4 * u]} m={m.gold} />
        <Box p={[0, -5 * u, 0.4 * u]} s={[4.4 * u, 2 * u, 5 * u]} m={m.dark} />
      </group>
    </group>
  );
  const arm = (r: RefObject<THREE.Group | null>, fore: RefObject<THREE.Group | null>, side: -1 | 1, children?: React.ReactNode) => (
    <group ref={r} position={[side * 6 * u, SHOULDER_Y, 0]}>
      <Box p={[0, -2 * u, 0]} s={[4 * u, 6 * u, 4 * u]} m={m.silver} />
      <Box p={[side * 0.3 * u, 0, 0]} s={[5.2 * u, 3.4 * u, 5.2 * u]} m={m.dark} />
      <Box p={[side * 0.5 * u, 1.5 * u, 0]} s={[4.6 * u, 1 * u, 4.6 * u]} m={m.gold} />
      <group ref={fore} position={[0, -UPPER_ARM, 0]}>
        <Box p={[0, 0, 0]} s={[4.3 * u, 1.8 * u, 4.3 * u]} m={m.dark} />
        <Box p={[0, 0, -2.2 * u]} s={[1.6 * u, 1.6 * u, 0.5 * u]} m={m.gold} />
        <Box p={[0, -2.5 * u, 0]} s={[3.8 * u, 5 * u, 3.8 * u]} m={m.silver} />
        <Box p={[0, -4.5 * u, 0]} s={[4.5 * u, 3 * u, 4.5 * u]} m={m.dark} />
        {children}
      </group>
    </group>
  );
  return (
    <group>
      <group ref={root}>
        {leg(legL, shinL, -2)}
        {leg(legR, shinR, 2)}
        {/* everything above the waist pivots at the hips */}
        <group ref={hips} position={[0, 12 * u, 0]}>
          <Box p={[0, 6 * u, 0]} s={[8 * u, 12 * u, 4 * u]} m={m.silver} />
          <Box p={[0, 7.5 * u, 2.15 * u]} s={[6 * u, 7 * u, 0.5 * u]} m={m.dark} />
          <Box p={[0, 8 * u, 2.45 * u]} s={[1 * u, 5 * u, 0.3 * u]} m={m.gold} />
          <Box p={[0, 9 * u, 2.45 * u]} s={[4 * u, 1 * u, 0.3 * u]} m={m.gold} />
          <Box p={[0, 1.5 * u, 0]} s={[8.6 * u, 1.6 * u, 4.6 * u]} m={m.grip} />
          <Box p={[0, 1.5 * u, 2.35 * u]} s={[1.8 * u, 1.8 * u, 0.4 * u]} m={m.gold} />
          <Box p={[0, -0.5 * u, 2.1 * u]} s={[4 * u, 3 * u, 0.4 * u]} m={m.cloth} />
          <group ref={cape} position={[0, 11.5 * u, -2.3 * u]}>
            <Box p={[0, -6.5 * u, 0]} s={[7.5 * u, 13 * u, 0.4 * u]} m={m.cloth} />
          </group>
          {/* back scabbard strap + sheathed sword (hilt over right shoulder) */}
          <group position={[0, 6 * u, -2.7 * u]} rotation={[0, 0, 0.75]}>
            <Box p={[0, 0, 0]} s={[1.2 * u, 15 * u, 0.4 * u]} m={m.grip} />
          </group>
          <group ref={backSword} position={[2.6 * u, 11.5 * u, -3.1 * u]} rotation={[0, 0, Math.PI - 0.65]}>
            <group rotation={[0, Math.PI / 2, 0]}><Sword m={m} /></group>
          </group>
          {arm(armL, foreL, -1)}
          {arm(armR, foreR, 1,
            <group ref={handSocket} position={[0, -FOREARM, 0]}>
              <group position={[0, -GRIP_TOP, 0]}><Sword m={m} /></group>
            </group>,
          )}
          <group ref={head} position={[0, 12 * u, 0]}>
            <Box p={[0, 4 * u, 0]} s={[8 * u, 8 * u, 8 * u]} m={m.silver} />
            <Box p={[0, 4.5 * u, 4.05 * u]} s={[6 * u, 1.2 * u, 0.2 * u]} m={m.visor} />
            <Box p={[0, 2.5 * u, 4.05 * u]} s={[1 * u, 3 * u, 0.2 * u]} m={m.visor} />
            <Box p={[0, 1 * u, 0]} s={[8.6 * u, 2 * u, 8.6 * u]} m={m.dark} />
            <Box p={[0, 6.5 * u, 4.2 * u]} s={[8.2 * u, 0.8 * u, 0.3 * u]} m={m.gold} />
            <Box p={[0, 8.5 * u, 0]} s={[1.5 * u, 1 * u, 8.4 * u]} m={m.dark} />
            <Box p={[0, 10 * u, -1 * u]} s={[1.2 * u, 2.5 * u, 7 * u]} m={m.cloth} />
            <Box p={[0, 9.5 * u, -4.5 * u]} s={[1.2 * u, 4 * u, 1.5 * u]} m={m.cloth} />
          </group>
        </group>
      </group>
      {/* sword dropped on death */}
      <group ref={groundSword} position={[1.1, 0.1, 0.4]} rotation={[0, 0.5, Math.PI / 2]} visible={false}>
        <Sword m={m} />
      </group>
    </group>
  );
}
