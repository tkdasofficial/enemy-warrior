// Pure animation data + player for the blocky Enemy. No React / three.js here,
// so the Enemy AI can later drive AnimationPlayer directly.

export type SwordSocket = "back" | "hand" | "ground";

export const NUM_KEYS = [
  "rootY", "rootRx",
  "hipsY", "hipsRx", "hipsRy",
  "headRx", "headRy",
  "armLRx", "armLRy", "armLRz", "elbowL", // elbow: negative bends the forearm forward
  "armRRx", "armRRy", "armRRz", "elbowR",
  "legLRx", "legRRx", "kneeL", "kneeR", // knee: positive bends the shin back
  "cape",
  // two-handed sword, authored directly in hips space (model pixels / radians); hands follow by IK
  "gripX", "gripY", "gripZ", "bladeP", "bladeY", "bladeR", "bladeT",
  "swordRx", "swordRz",
  "twoHand", // 0..1: off-hand reaches for the grip (IK in EnemyModel)
] as const;
export type NumKey = (typeof NUM_KEYS)[number];
export type Pose = Record<NumKey, number> & { socket: SwordSocket };

export const BASE_POSE: Pose = {
  rootY: 0, rootRx: 0, hipsY: 0, hipsRx: 0, hipsRy: 0, headRx: 0, headRy: 0,
  armLRx: 0, armLRy: 0, armLRz: 0, elbowL: -0.15, armRRx: 0, armRRy: 0, armRRz: 0, elbowR: -0.15,
  legLRx: 0, legRRx: 0, kneeL: 0.03, kneeR: 0.03, cape: 0.05,
  gripX: 0, gripY: 8.5, gripZ: 6.5, bladeP: 0.3, bladeY: 0, bladeR: 0, bladeT: 0, swordRx: Math.PI / 2, swordRz: 0, twoHand: 0, socket: "back",
};
const P = (p: Partial<Pose>, from: Pose = BASE_POSE): Pose => ({ ...from, ...p });

/** Both hands on the hilt, blade raised upward. */
export const COMBAT_POSE = P({
  socket: "hand", armRRx: -1.45, armRRz: -0.45, elbowR: -0.55, armLRx: -1.45, armLRz: 0.45, elbowL: -0.55,
  twoHand: 1, swordRx: 2.45, swordRz: 0.45, legLRx: -0.3, kneeL: 0.25, legRRx: 0.25, kneeR: 0.35,
  hipsY: -0.06, hipsRx: 0.05, cape: 0.1,
});
/** One hand, blade pointed down and forward. */
export const LOWERED_POSE = P({
  socket: "hand", armRRx: -0.25, armRRz: 0.05, elbowR: -0.35, swordRx: 2.75, armLRx: -0.1, armLRz: 0.1, elbowL: -0.3,
  hipsRx: 0.08, kneeL: 0.12, kneeR: 0.18, hipsY: -0.02,
});
/** Hand reaching behind the head to the hilt on the back. */
const OVER_SHOULDER = P({ armRRx: -2.7, armRRz: 0.35, elbowR: -1.6, headRy: 0.25, armLRx: -0.2, hipsRy: 0.15 });
const SLASH_LOW = P({ gripX: 1.2, gripY: 6, gripZ: 5.6, bladeP: 1.85, hipsRx: 0.3, legLRx: -0.55, kneeL: 0.5, legRRx: 0.4, kneeR: 0.3, hipsY: -0.12, cape: 0.35 }, COMBAT_POSE);

export type Ease = "smooth" | "in" | "out" | "linear";
export interface Key { t: number; pose: Pose; ease: Ease } // t normalised 0..1; ease shapes the segment ending here
export interface Clip {
  id: string; label: string; duration: number; loop: boolean; keys: Key[];
  /** Normalised window in which the clip can't be cut off (sword behind the head); a new request waits until it ends. */
  lock?: [number, number];
}
export const isLocked = (c: Clip, n: number) => !!c.lock && n >= c.lock[0] && n < c.lock[1];

const K = (t: number, pose: Pose, ease: Ease = "smooth"): Key => ({ t, pose, ease });
const C = (p: Partial<Pose>) => P(p, COMBAT_POSE);

/** Gait cycle: contact -> passing (swing knee bends) -> contact -> passing. */
const gait = (leg: number, arm: number, knee: number, elbow: number, extra: Partial<Pose>, bob: number) => {
  const a = (l: number) => ({ legLRx: l * leg, legRRx: -l * leg, armLRx: -l * arm, armRRx: l * arm, elbowL: elbow, elbowR: elbow, kneeL: 0.08, kneeR: 0.08, ...extra });
  return [
    K(0, P({ ...a(1), hipsY: -bob * 0.4 })),
    K(0.25, P({ legLRx: -0.1, legRRx: 0.1, kneeL: knee, kneeR: 0.1, armLRx: 0, armRRx: 0, elbowL: elbow, elbowR: elbow, ...extra, hipsY: bob })),
    K(0.5, P({ ...a(-1), hipsY: -bob * 0.4 })),
    K(0.75, P({ legLRx: 0.1, legRRx: -0.1, kneeL: 0.1, kneeR: knee, armLRx: 0, armRRx: 0, elbowL: elbow, elbowR: elbow, ...extra, hipsY: bob })),
    K(1, P({ ...a(1), hipsY: -bob * 0.4 })),
  ];
};

export const CLIPS: Clip[] = [
  { id: "idle", label: "Idle", duration: 3.0, loop: true, keys: [
    K(0, BASE_POSE),
    K(0.5, P({ hipsY: -0.015, armLRz: 0.06, armRRz: -0.06, elbowL: -0.22, elbowR: -0.22, headRx: 0.05, headRy: 0.06, cape: 0.08 })),
    K(1, BASE_POSE),
  ] },
  { id: "walk", label: "Walk", duration: 1.0, loop: true, keys: gait(0.55, 0.45, 0.75, -0.3, { cape: 0.2, hipsRx: 0.04 }, 0.04) },
  { id: "run", label: "Run", duration: 0.62, loop: true, keys: gait(1.0, 0.9, 1.6, -1.3, { hipsRx: 0.28, headRx: -0.18, cape: 0.6 }, 0.1) },
  { id: "draw", label: "Draw Sword", duration: 1.2, loop: false, lock: [0.05, 0.75], keys: [
    K(0, BASE_POSE),
    K(0.32, OVER_SHOULDER, "out"),
    K(0.38, P({ socket: "hand", swordRx: Math.PI / 2 }, OVER_SHOULDER)),
    K(0.55, P({ socket: "hand", armRRx: -2.9, armRRz: 0.4, elbowR: -0.4, swordRx: 1.8, hipsRy: 0.1, headRy: 0.15 }), "in"),
    K(0.75, P({ socket: "hand", armRRx: -1.8, armRRz: -0.2, elbowR: -0.5, swordRx: 2.2, armLRx: -0.8, armLRz: 0.3, elbowL: -0.5, twoHand: 0.5, cape: 0.2 })),
    K(0.9, C({ hipsY: -0.08, kneeL: 0.32, kneeR: 0.42 }), "out"),
    K(1, COMBAT_POSE),
  ] },
  // Two-handed clips author the SWORD (grip centre + blade angles); both arms solve to it with IK,
  // so the elbows bend naturally and both fists stay on the hilt.
  { id: "slash1", label: "Slash 1 (Overhead)", duration: 1.0, loop: false, keys: [
    K(0, COMBAT_POSE),
    K(0.15, C({ gripX: 0.5, gripY: 12, gripZ: 6.5, bladeP: 0.05, hipsRy: 0.1, headRx: -0.05 })),
    // wind-up: hands above the brow, blade upright in front of the helmet, torso leaning back
    K(0.36, C({ gripX: 0.8, gripY: 14.5, gripZ: 6.6, bladeP: -0.02, hipsRx: -0.16, hipsRy: 0.15, headRx: 0.1, legLRx: -0.2, legRRx: 0.3, kneeR: 0.2, cape: 0.2 }), "out"),
    K(0.44, C({ gripX: 0.8, gripY: 14.8, gripZ: 6.6, bladeP: -0.04, hipsRx: -0.18, hipsRy: 0.16, headRx: 0.12, legLRx: -0.2, legRRx: 0.3, kneeR: 0.2, cape: 0.2 })),
    // explosive chop: elbows extend, blade arcs forward
    K(0.58, C({ gripX: 1, gripY: 7, gripZ: 6.5, bladeP: 1.5, hipsRx: 0.25, legLRx: -0.55, kneeL: 0.5, legRRx: 0.4, kneeR: 0.3, hipsY: -0.1, cape: 0.5 }), "in"),
    K(0.7, SLASH_LOW, "out"),
    K(0.84, P({ hipsRx: 0.27, hipsY: -0.11, gripY: 6.2, bladeP: 1.8 }, SLASH_LOW)),
    K(1, SLASH_LOW, "out"),
  ] },
  { id: "slash2", label: "Slash 2 (Diagonal)", duration: 1.0, loop: false, keys: [
    K(0, COMBAT_POSE),
    K(0.15, C({ gripX: 1.5, gripY: 12, gripZ: 6.5, bladeP: 0, bladeR: -0.3, hipsRy: 0.2, headRy: -0.1 })),
    // wind-up high on the sword side, tip leaning outward (away from the helmet)
    K(0.36, C({ gripX: 3, gripY: 14, gripZ: 5.5, bladeP: -0.1, bladeR: -0.6, hipsRy: 0.5, headRy: -0.2, legRRx: 0.35, kneeR: 0.3, cape: 0.2 }), "out"),
    K(0.44, C({ gripX: 3.2, gripY: 14.3, gripZ: 5.5, bladeP: -0.12, bladeR: -0.65, hipsRy: 0.55, headRy: -0.25, legRRx: 0.35, kneeR: 0.3, cape: 0.2 })),
    // cut down across the body to the opposite hip
    K(0.6, C({ gripX: 0, gripY: 6.8, gripZ: 6, bladeP: 1.45, bladeR: 0.6, hipsRy: -0.6, hipsRx: 0.22, headRy: 0.2, legLRx: -0.5, kneeL: 0.45, legRRx: 0.4, kneeR: 0.3, hipsY: -0.08, cape: 0.5 }), "in"),
    K(0.72, C({ gripX: 0.3, gripY: 6, gripZ: 5.2, bladeP: 1.75, bladeR: 0.7, hipsRy: -0.68, hipsRx: 0.26, headRy: 0.2, legLRx: -0.5, kneeL: 0.5, legRRx: 0.4, kneeR: 0.3, hipsY: -0.1, cape: 0.35 }), "out"),
    K(0.86, C({ gripX: 0.3, gripY: 6.2, gripZ: 5.2, bladeP: 1.7, bladeR: 0.68, hipsRy: -0.64, hipsRx: 0.24, headRy: 0.2, legLRx: -0.5, kneeL: 0.48, legRRx: 0.4, kneeR: 0.3, hipsY: -0.1, cape: 0.3 })),
    K(1, C({ gripX: 0.3, gripY: 6, gripZ: 5.2, bladeP: 1.75, bladeR: 0.7, hipsRy: -0.66, hipsRx: 0.25, headRy: 0.2, legLRx: -0.5, kneeL: 0.5, legRRx: 0.4, kneeR: 0.3, hipsY: -0.1, cape: 0.3 }), "out"),
  ] },
  { id: "slash3", label: "Slash 3 (Sweep)", duration: 1.1, loop: false, keys: [
    K(0, COMBAT_POSE),
    // coil: blade level, pointing out to the sword side, edge leading
    K(0.3, C({ gripX: 4, gripY: 9, gripZ: 5, bladeP: 1.45, bladeY: 1.0, bladeT: 1.57, hipsRy: 0.9, headRy: -0.5, hipsY: -0.1, legRRx: 0.35, kneeR: 0.3, kneeL: 0.2, cape: 0.15 }), "out"),
    K(0.4, C({ gripX: 4.2, gripY: 9, gripZ: 4.8, bladeP: 1.45, bladeY: 1.1, bladeT: 1.57, hipsRy: 0.95, headRy: -0.55, hipsY: -0.1, legRRx: 0.35, kneeR: 0.3, kneeL: 0.2, cape: 0.15 })),
    // uncoil: level sweep through the front
    K(0.62, C({ gripX: -1.2, gripY: 9, gripZ: 5, bladeP: 1.5, bladeY: -1.0, bladeT: 1.57, hipsRy: -0.95, headRy: 0.4, hipsY: -0.12, legLRx: -0.5, kneeL: 0.45, legRRx: 0.2, kneeR: 0.2, cape: 0.5 }), "in"),
    K(0.75, C({ gripX: -1.8, gripY: 9, gripZ: 4.4, bladeP: 1.5, bladeY: -1.2, bladeT: 1.57, hipsRy: -1.05, headRy: 0.45, hipsY: -0.12, legLRx: -0.5, kneeL: 0.5, legRRx: 0.2, kneeR: 0.2, cape: 0.4 }), "out"),
    K(0.88, C({ gripX: -1.6, gripY: 9, gripZ: 4.5, bladeP: 1.5, bladeY: -1.15, bladeT: 1.57, hipsRy: -1.0, headRy: 0.45, hipsY: -0.11, legLRx: -0.5, kneeL: 0.48, legRRx: 0.2, kneeR: 0.2, cape: 0.3 })),
    K(1, C({ gripX: -1.8, gripY: 9, gripZ: 4.4, bladeP: 1.5, bladeY: -1.2, bladeT: 1.57, hipsRy: -1.02, headRy: 0.45, hipsY: -0.12, legLRx: -0.5, kneeL: 0.5, legRRx: 0.2, kneeR: 0.2, cape: 0.3 }), "out"),
  ] },
  { id: "recover", label: "Attack Recovery", duration: 0.9, loop: false, keys: [
    K(0, SLASH_LOW),
    K(0.45, C({ gripX: 0.8, gripY: 7.5, gripZ: 6.2, bladeP: 0.9, hipsRx: 0.12, hipsY: -0.08, kneeL: 0.35 })),
    K(0.8, C({ hipsY: -0.07 }), "out"),
    K(1, COMBAT_POSE),
  ] },
  { id: "look", label: "Look Around", duration: 4.0, loop: true, keys: [
    K(0, BASE_POSE),
    K(0.12, P({ headRy: 0.1 })),
    K(0.25, P({ headRy: 0.95, hipsRy: 0.18, headRx: 0.1, elbowR: -0.3 }), "out"),
    K(0.42, P({ headRy: 0.9, hipsRy: 0.16, headRx: -0.18, elbowR: -0.3 })),
    K(0.5, P({ headRy: 0.3, hipsRy: 0.05 })),
    K(0.68, P({ headRy: -0.95, hipsRy: -0.18, headRx: 0.05, elbowL: -0.3 }), "out"),
    K(0.86, P({ headRy: -0.9, hipsRy: -0.16, headRx: 0.22, elbowL: -0.3 })),
    K(1, BASE_POSE),
  ] },
  { id: "lowered", label: "One-Hand Lowered", duration: 2.4, loop: true, keys: [
    K(0, LOWERED_POSE),
    K(0.5, P({ hipsY: -0.035, armRRx: -0.32, elbowR: -0.42, headRy: 0.2, cape: 0.1 }, LOWERED_POSE)),
    K(1, LOWERED_POSE),
  ] },
  { id: "sheath", label: "Sheath Sword", duration: 1.2, loop: false, lock: [0.3, 0.85], keys: [
    K(0, COMBAT_POSE),
    K(0.25, P({ socket: "hand", armRRx: -1.8, armRRz: -0.2, elbowR: -0.5, swordRx: 2.2, armLRx: -0.3, armLRz: 0.1, elbowL: -0.3 })),
    K(0.45, P({ socket: "hand", armRRx: -2.9, armRRz: 0.4, elbowR: -0.4, swordRx: 1.8, hipsRy: 0.1, headRy: 0.15 })),
    K(0.62, P({ socket: "hand" }, OVER_SHOULDER), "in"),
    K(0.66, OVER_SHOULDER),
    K(1, BASE_POSE, "out"),
  ] },
  { id: "hit", label: "Hit Reaction", duration: 0.8, loop: false, keys: [
    K(0, COMBAT_POSE),
    K(0.12, C({ hipsRx: -0.45, headRx: -0.5, gripY: 10, gripZ: 6, bladeP: -0.05, legRRx: 0.4, kneeR: 0.45, hipsY: 0.02, cape: 0.45 }), "out"),
    K(0.4, C({ hipsRx: 0.15, headRx: 0.12, hipsY: -0.1, kneeL: 0.4, kneeR: 0.5, cape: 0.2 })),
    K(1, COMBAT_POSE, "out"),
  ] },
  { id: "death", label: "Death", duration: 2.2, loop: false, keys: [
    K(0, COMBAT_POSE),
    K(0.1, C({ hipsRx: -0.4, headRx: -0.5, gripY: 10, gripZ: 6, bladeP: -0.05, cape: 0.4 }), "out"),
    // sword falls, knees buckle
    K(0.28, P({ socket: "ground", hipsRx: 0.4, hipsY: -0.25, headRx: 0.4, armRRx: -0.3, armLRx: -0.3, armRRz: 0.3, armLRz: -0.3, elbowL: -0.25, elbowR: -0.25, legLRx: -0.6, legRRx: -0.6, kneeL: 0.95, kneeR: 0.95 })),
    K(0.42, P({ socket: "ground", hipsRx: 0.5, hipsY: -0.35, headRx: 0.5, armRRx: -0.2, armLRx: -0.2, armRRz: 0.25, armLRz: -0.25, elbowL: -0.2, elbowR: -0.2, legLRx: -0.9, legRRx: -0.9, kneeL: 1.3, kneeR: 1.3 }), "out"),
    // topples backward
    K(0.78, P({ socket: "ground", rootRx: -1.5, rootY: 0.25, armRRx: -2.7, armLRx: -2.7, armRRz: 0.6, armLRz: -0.6, elbowL: -0.3, elbowR: -0.3, headRx: -0.25, headRy: 0.4, legLRx: 0.2, kneeL: 0.25, kneeR: 0.1, cape: 0 }), "in"),
    K(0.87, P({ socket: "ground", rootRx: -1.42, rootY: 0.29, armRRx: -2.6, armLRx: -2.8, armRRz: 0.6, armLRz: -0.6, elbowL: -0.4, elbowR: -0.35, headRx: -0.2, headRy: 0.5, legLRx: 0.2, kneeL: 0.3, kneeR: 0.15, cape: 0 }), "out"),
    K(1, P({ socket: "ground", rootRx: -1.5, rootY: 0.25, armRRx: -2.7, armLRx: -2.8, armRRz: 0.65, armLRz: -0.6, elbowL: -0.3, elbowR: -0.3, headRx: -0.3, headRy: 0.55, legLRx: 0.2, kneeL: 0.25, kneeR: 0.1, cape: 0 }), "out"),
  ] },
];
export const CLIP_BY_ID = Object.fromEntries(CLIPS.map((c) => [c.id, c])) as Record<string, Clip>;

const smooth = (x: number) => x * x * (3 - 2 * x);
const EASES: Record<Ease, (x: number) => number> = {
  smooth,
  linear: (x) => x,
  in: (x) => x * x * x, // accelerate into a strike
  out: (x) => 1 - (1 - x) ** 3, // decelerate into a hold
};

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
  const w = span > 0 ? EASES[b.ease](Math.min(Math.max((n - a.t) / span, 0), 1)) : 1;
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

  /** Clip waiting for the current one to leave its locked window. */
  pending: string | null = null;

  play(id: string) {
    const next = CLIP_BY_ID[id];
    if (!next) return;
    if (this.playing && isLocked(this.clip, this.progress)) { this.pending = id; return; }
    this.pending = null;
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
    if (this.pending && !isLocked(this.clip, this.progress)) this.play(this.pending);
    const target = sampleClip(this.clip, this.time);
    if (this.from && this.blend < BLEND_TIME) {
      this.pose = lerpPose(this.from, target, smooth(this.blend / BLEND_TIME), target.socket);
    } else {
      this.from = null;
      this.pose = target;
    }
    return this.pose;
  }
}
