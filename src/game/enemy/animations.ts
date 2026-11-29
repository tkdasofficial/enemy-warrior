// Pure animation data + player for the blocky Enemy. No React / three.js here,
// so the Enemy AI can later drive AnimationPlayer directly.

export type SwordSocket = "back" | "hand" | "ground";

export const NUM_KEYS = [
  "rootY", "rootRx",
  "hipsY", "hipsRx", "hipsRy",
  "headRx", "headRy",
  "armLRx", "armLRy", "armLRz",
  "armRRx", "armRRy", "armRRz",
  "legLRx", "legRRx",
  "swordRx", "swordRz",
  "twoHand", // 0..1: off-hand reaches for the grip (IK in EnemyModel)
] as const;
export type NumKey = (typeof NUM_KEYS)[number];
export type Pose = Record<NumKey, number> & { socket: SwordSocket };

export const BASE_POSE: Pose = {
  rootY: 0, rootRx: 0, hipsY: 0, hipsRx: 0, hipsRy: 0, headRx: 0, headRy: 0,
  armLRx: 0, armLRy: 0, armLRz: 0, armRRx: 0, armRRy: 0, armRRz: 0,
  legLRx: 0, legRRx: 0, swordRx: Math.PI / 2, swordRz: 0, twoHand: 0, socket: "back",
};
const P = (p: Partial<Pose>, from: Pose = BASE_POSE): Pose => ({ ...from, ...p });

/** Both hands on the hilt, blade raised upward. */
export const COMBAT_POSE = P({
  socket: "hand", armRRx: -1.75, armRRz: -0.45, armLRx: -1.75, armLRz: 0.45,
  twoHand: 1, swordRx: 1.9, swordRz: 0.45, legLRx: -0.3, legRRx: 0.25, hipsY: -0.04, hipsRx: 0.05,
});
/** One hand, blade pointed down and forward. */
export const LOWERED_POSE = P({
  socket: "hand", armRRx: -0.35, armRRz: 0.05, swordRx: 2.5, armLRx: -0.15, armLRz: 0.1, hipsRx: 0.08,
});
const OVER_SHOULDER = P({ armRRx: -2.9, armRRz: 0.35, headRy: 0.25, armLRx: -0.2 });
const SLASH_LOW = P({ armRRx: -0.55, armLRx: -0.6, swordRx: 2.45, hipsRx: 0.3, legLRx: -0.6, legRRx: 0.4, hipsY: -0.1 }, COMBAT_POSE);

export interface Key { t: number; pose: Pose } // t normalised 0..1
export interface Clip { id: string; label: string; duration: number; loop: boolean; keys: Key[] }

const K = (t: number, pose: Pose): Key => ({ t, pose });
const walkKeys = (leg: number, arm: number, extra: Partial<Pose>, bob: number) => [
  K(0, P({ legLRx: leg, legRRx: -leg, armLRx: -arm, armRRx: arm, hipsY: 0, ...extra })),
  K(0.25, P({ hipsY: bob, ...extra })),
  K(0.5, P({ legLRx: -leg, legRRx: leg, armLRx: arm, armRRx: -arm, hipsY: 0, ...extra })),
  K(0.75, P({ hipsY: bob, ...extra })),
  K(1, P({ legLRx: leg, legRRx: -leg, armLRx: -arm, armRRx: arm, hipsY: 0, ...extra })),
];

export const CLIPS: Clip[] = [
  { id: "idle", label: "Idle", duration: 2.4, loop: true, keys: [
    K(0, BASE_POSE),
    K(0.5, P({ hipsY: -0.02, armLRz: 0.06, armRRz: -0.06, headRx: 0.04 })),
    K(1, BASE_POSE),
  ] },
  { id: "walk", label: "Walk", duration: 1.0, loop: true, keys: walkKeys(0.6, 0.5, {}, 0.04) },
  { id: "run", label: "Run", duration: 0.6, loop: true, keys: walkKeys(1.1, 1.0, { hipsRx: 0.25, headRx: -0.15 }, 0.1) },
  { id: "draw", label: "Draw Sword", duration: 1.1, loop: false, keys: [
    K(0, BASE_POSE),
    K(0.35, OVER_SHOULDER),
    K(0.4, P({ socket: "hand", swordRx: Math.PI / 2 }, OVER_SHOULDER)),
    K(0.7, P({ socket: "hand", armRRx: -1.6, armRRz: -0.2, armLRx: -0.8, armLRz: 0.3, twoHand: 0.4 })),
    K(1, COMBAT_POSE),
  ] },
  { id: "slash1", label: "Slash 1 (Overhead)", duration: 1.0, loop: false, keys: [
    K(0, COMBAT_POSE),
    // wind-up: blade cocked up and back over the head
    K(0.15, P({ armRRx: -2.0, armRRz: 0.15, armLRx: -2.0, swordRx: 2.0, swordRz: 0.1, hipsRy: 0.12, headRy: -0.15 }, COMBAT_POSE)),
    K(0.35, P({ armRRx: -2.55, armRRz: 0.4, armLRx: -2.5, swordRx: 1.4, swordRz: -0.1, hipsRx: -0.12, hipsRy: 0.25, headRy: -0.3, legLRx: -0.2, legRRx: 0.3 }, COMBAT_POSE)),
    K(0.42, P({ armRRx: -2.6, armRRz: 0.42, armLRx: -2.55, swordRx: 1.35, swordRz: -0.1, hipsRx: -0.14, hipsRy: 0.28, headRy: -0.32, legLRx: -0.2, legRRx: 0.3 }, COMBAT_POSE)),
    // fast chop down, wrists snap so the blade follows through forward
    K(0.58, P({ armRRx: -0.9, armLRx: -0.9, swordRx: 2.2, hipsRx: 0.25, legLRx: -0.55, legRRx: 0.4, hipsY: -0.08 }, COMBAT_POSE)),
    K(0.7, SLASH_LOW),
    K(1, SLASH_LOW),
  ] },
  { id: "slash2", label: "Slash 2 (Diagonal)", duration: 1.0, loop: false, keys: [
    K(0, COMBAT_POSE),
    // wind-up high over the sword-side shoulder
    K(0.35, P({ armRRx: -2.4, armRRz: 0.75, armLRx: -2.4, swordRx: 1.5, swordRz: -0.3, hipsRy: 0.6, headRy: -0.25, legRRx: 0.35 }, COMBAT_POSE)),
    K(0.42, P({ armRRx: -2.45, armRRz: 0.8, armLRx: -2.45, swordRx: 1.45, swordRz: -0.35, hipsRy: 0.65, headRy: -0.3, legRRx: 0.35 }, COMBAT_POSE)),
    // cut across the body to the opposite hip
    K(0.6, P({ armRRx: -0.8, armRRz: 0.15, armLRx: -0.8, swordRx: 2.3, swordRz: -0.2, hipsRy: -0.65, hipsRx: 0.22, headRy: 0.2, legLRx: -0.5, legRRx: 0.4, hipsY: -0.06 }, COMBAT_POSE)),
    K(0.72, P({ armRRx: -0.65, armRRz: 0.2, armLRx: -0.65, swordRx: 2.45, swordRz: -0.25, hipsRy: -0.7, hipsRx: 0.25, headRy: 0.2, legLRx: -0.5, legRRx: 0.4, hipsY: -0.08 }, COMBAT_POSE)),
    K(1, P({ armRRx: -0.65, armRRz: 0.2, armLRx: -0.65, swordRx: 2.45, swordRz: -0.25, hipsRy: -0.7, hipsRx: 0.25, headRy: 0.2, legLRx: -0.5, legRRx: 0.4, hipsY: -0.08 }, COMBAT_POSE)),
  ] },
  { id: "slash3", label: "Slash 3 (Sweep)", duration: 1.1, loop: false, keys: [
    K(0, COMBAT_POSE),
    // arms level, blade pointed forward, torso coiled to the sword side
    K(0.35, P({ armRRx: -1.45, armLRx: -1.45, swordRx: 2.85, swordRz: 0.35, hipsRy: 1.15, headRy: -0.6, hipsY: -0.08, legRRx: 0.35 }, COMBAT_POSE)),
    K(0.42, P({ armRRx: -1.45, armLRx: -1.45, swordRx: 2.85, swordRz: 0.35, hipsRy: 1.2, headRy: -0.65, hipsY: -0.08, legRRx: 0.35 }, COMBAT_POSE)),
    // uncoil: level horizontal sweep through the front
    K(0.62, P({ armRRx: -1.5, armLRx: -1.5, swordRx: 2.85, swordRz: 0.35, hipsRy: -1.2, headRy: 0.45, hipsY: -0.1, legLRx: -0.5, legRRx: 0.2 }, COMBAT_POSE)),
    K(0.74, P({ armRRx: -1.4, armLRx: -1.4, swordRx: 2.8, swordRz: 0.35, hipsRy: -1.3, headRy: 0.5, hipsY: -0.1, legLRx: -0.5, legRRx: 0.2 }, COMBAT_POSE)),
    K(1, P({ armRRx: -1.4, armLRx: -1.4, swordRx: 2.8, swordRz: 0.35, hipsRy: -1.3, headRy: 0.5, hipsY: -0.1, legLRx: -0.5, legRRx: 0.2 }, COMBAT_POSE)),
  ] },
  { id: "recover", label: "Attack Recovery", duration: 0.8, loop: false, keys: [
    K(0, SLASH_LOW),
    K(0.4, P({ hipsRx: 0.12, hipsY: -0.06 }, P({ armRRx: -1.3, armLRx: -1.3 }, COMBAT_POSE))),
    K(1, COMBAT_POSE),
  ] },
  { id: "look", label: "Look Around", duration: 3.6, loop: true, keys: [
    K(0, BASE_POSE),
    K(0.2, P({ headRy: 0.9, hipsRy: 0.15, headRx: 0.1 })),
    K(0.4, P({ headRy: 0.9, hipsRy: 0.15, headRx: -0.15 })),
    K(0.65, P({ headRy: -0.9, hipsRy: -0.15, headRx: 0.05 })),
    K(0.85, P({ headRy: -0.9, hipsRy: -0.15, headRx: 0.2 })),
    K(1, BASE_POSE),
  ] },
  { id: "lowered", label: "One-Hand Lowered", duration: 2.2, loop: true, keys: [
    K(0, LOWERED_POSE),
    K(0.5, P({ hipsY: -0.02, armRRx: -0.42, headRy: 0.2 }, LOWERED_POSE)),
    K(1, LOWERED_POSE),
  ] },
  { id: "sheath", label: "Sheath Sword", duration: 1.1, loop: false, keys: [
    K(0, COMBAT_POSE),
    K(0.3, P({ socket: "hand", armRRx: -1.6, armRRz: -0.2, armLRx: -0.3, armLRz: 0.1 })),
    K(0.6, P({ socket: "hand" }, OVER_SHOULDER)),
    K(0.65, OVER_SHOULDER),
    K(1, BASE_POSE),
  ] },
  { id: "hit", label: "Hit Reaction", duration: 0.7, loop: false, keys: [
    K(0, COMBAT_POSE),
    K(0.18, P({ hipsRx: -0.45, headRx: -0.5, armRRx: -1.3, armLRx: -1.1, armLRz: 0.7, hipsY: 0.02, legRRx: 0.4 }, COMBAT_POSE)),
    K(0.45, P({ hipsRx: 0.15, headRx: 0.1, hipsY: -0.06 }, COMBAT_POSE)),
    K(1, COMBAT_POSE),
  ] },
  { id: "death", label: "Death", duration: 1.8, loop: false, keys: [
    K(0, COMBAT_POSE),
    K(0.15, P({ hipsRx: -0.4, headRx: -0.5, armRRx: -1.0, armLRx: -1.0 }, COMBAT_POSE)),
    K(0.3, P({ socket: "ground", hipsRx: 0.35, hipsY: -0.15, headRx: 0.4, armRRx: -0.3, armLRx: -0.3, armRRz: 0.3, armLRz: -0.3, legLRx: -0.6, legRRx: -0.6 })),
    K(0.75, P({ socket: "ground", rootRx: -1.5, rootY: 0.25, armRRx: -2.7, armLRx: -2.7, armRRz: 0.6, armLRz: -0.6, headRx: -0.25, headRy: 0.4, legLRx: 0.2 })),
    K(0.85, P({ socket: "ground", rootRx: -1.45, rootY: 0.29, armRRx: -2.6, armLRx: -2.8, armRRz: 0.6, armLRz: -0.6, headRx: -0.2, headRy: 0.5, legLRx: 0.2 })),
    K(1, P({ socket: "ground", rootRx: -1.5, rootY: 0.25, armRRx: -2.7, armLRx: -2.8, armRRz: 0.65, armLRz: -0.6, headRx: -0.3, headRy: 0.55, legLRx: 0.2 })),
  ] },
];
export const CLIP_BY_ID = Object.fromEntries(CLIPS.map((c) => [c.id, c])) as Record<string, Clip>;

const ease = (x: number) => x * x * (3 - 2 * x);

export function lerpPose(a: Pose, b: Pose, w: number, socket: SwordSocket): Pose {
  const out = { socket } as Pose;
  for (const k of NUM_KEYS) out[k] = a[k] + (b[k] - a[k]) * w;
  return out;
}

/** Pose of a clip at absolute time t (seconds). Sword socket switches discretely at keyframes. */
export function sampleClip(clip: Clip, time: number): Pose {
  const n = clip.loop ? ((time % clip.duration) + clip.duration) % clip.duration / clip.duration
    : Math.min(Math.max(time / clip.duration, 0), 1);
  const keys = clip.keys;
  let i = 0;
  while (i < keys.length - 2 && n >= keys[i + 1]!.t) i++;
  const a = keys[i]!, b = keys[i + 1] ?? a;
  const span = b.t - a.t;
  const w = span > 0 ? ease(Math.min(Math.max((n - a.t) / span, 0), 1)) : 1;
  return lerpPose(a.pose, b.pose, w, n >= b.t ? b.pose.socket : a.pose.socket);
}

export const BLEND_TIME = 0.22;

/** Plays one clip at a time with a short cross-fade when switching. */
export class AnimationPlayer {
  clip: Clip = CLIP_BY_ID["idle"]!;
  time = 0;
  playing = true;
  pose: Pose = { ...BASE_POSE };
  private from: Pose | null = null;
  private blend = 0;

  play(id: string) {
    const next = CLIP_BY_ID[id];
    if (!next) return;
    this.from = { ...this.pose };
    this.blend = 0;
    this.clip = next;
    this.time = 0;
    this.playing = true;
  }
  resume() {
    if (!this.clip.loop && this.time >= this.clip.duration) this.time = 0;
    this.playing = true;
  }
  pause() { this.playing = false; }
  /** Jump to a normalised point (0..1) in the current clip, without blending. */
  seek(n: number) { this.time = Math.min(Math.max(n, 0), 1) * this.clip.duration; this.from = null; this.pose = sampleClip(this.clip, this.time); }
  reset() { this.time = 0; this.from = null; this.pose = sampleClip(this.clip, 0); }
  get finished() { return !this.clip.loop && this.time >= this.clip.duration; }
  get progress() { return this.clip.loop ? (this.time % this.clip.duration) / this.clip.duration : Math.min(this.time / this.clip.duration, 1); }

  update(dt: number): Pose {
    if (this.playing) {
      this.time += dt;
      if (!this.clip.loop && this.time >= this.clip.duration) { this.time = this.clip.duration; this.playing = false; }
      if (this.from) this.blend += dt;
    }
    const target = sampleClip(this.clip, this.time);
    if (this.from && this.blend < BLEND_TIME) {
      this.pose = lerpPose(this.from, target, ease(this.blend / BLEND_TIME), target.socket);
    } else {
      this.from = null;
      this.pose = target;
    }
    return this.pose;
  }
}
