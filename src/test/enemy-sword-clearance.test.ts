import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { CLIPS, sampleClip, type Pose } from "../game/enemy/animations";

// Mirrors the joint layout in EnemyModel.tsx (1 unit = 1/8).
const u = 1 / 8;
function bladeHitsHead(p: Pose): boolean {
  const root = new THREE.Object3D(); root.position.y = p.rootY; root.rotation.x = p.rootRx;
  const hips = new THREE.Object3D(); hips.position.y = 12 * u + p.hipsY; hips.rotation.set(p.hipsRx, p.hipsRy, 0); root.add(hips);
  const head = new THREE.Object3D(); head.position.y = 12 * u; head.rotation.set(p.headRx, p.headRy, 0); hips.add(head);
  const arm = new THREE.Object3D(); arm.position.set(6 * u, 11 * u, 0); arm.rotation.set(p.armRRx, p.armRRy, p.armRRz); hips.add(arm);
  const fore = new THREE.Object3D(); fore.position.y = -5 * u; fore.rotation.x = p.elbowR; arm.add(fore);
  const sock = new THREE.Object3D(); sock.position.y = -5 * u; sock.rotation.set(p.swordRx, 0, p.swordRz); fore.add(sock);
  root.updateMatrixWorld(true);
  const m = 4.6 * u;
  for (let y = 4.6; y <= 22; y += 0.5) {
    const v = new THREE.Vector3(0, (y - 1.8) * u, 0);
    sock.localToWorld(v); head.worldToLocal(v);
    if (Math.abs(v.x) < m && Math.abs(v.z) < m && v.y > -0.5 * u && v.y < 8.8 * u) return true;
  }
  return false;
}

describe("sword never passes through the helmet", () => {
  for (const c of CLIPS) {
    it(c.label, () => {
      const bad: number[] = [];
      for (let t = 0; t <= c.duration + 1e-6; t += c.duration / 200) {
        const p = sampleClip(c, t);
        if (p.socket === "hand" && bladeHitsHead(p)) bad.push(+(t / c.duration).toFixed(2));
      }
      expect(bad).toEqual([]);
    });
  }
});

import { isLocked, lerpPose } from "../game/enemy/animations";
describe("switching between animations never drags the sword through the helmet", () => {
  it("all clip-to-clip cross-fades", () => {
    const bad: string[] = [];
    for (const a of CLIPS) for (const b of CLIPS) for (let f = 0; f <= 1; f += 0.05) {
      if (isLocked(a, f)) continue; // player defers switches inside a locked window
      const from = sampleClip(a, a.duration * f), to = sampleClip(b, 0);
      for (let w = 0; w <= 1; w += 0.05) {
        const p = lerpPose(from, to, w, to.socket);
        if (p.socket === "hand" && bladeHitsHead(p)) { bad.push(`${a.id}@${f}->${b.id}`); break; }
      }
    }
    expect(bad).toEqual([]);
  });
});
