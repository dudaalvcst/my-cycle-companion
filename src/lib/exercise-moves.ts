export type Pt = [number, number];
export type Pose = { head: Pt; neck: Pt; mid?: Pt; hip: Pt; le: Pt; lh: Pt; re: Pt; rh: Pt; lk: Pt; lf: Pt; rk: Pt; rf: Pt };

const stand: Pose = { head: [50, 17], neck: [50, 27], hip: [50, 52], le: [44, 39], lh: [43, 51], re: [56, 39], rh: [57, 51], lk: [47, 71], lf: [46, 90], rk: [53, 71], rf: [54, 90] };
const hips = { le: [42, 42] as Pt, lh: [46, 52] as Pt, re: [58, 42] as Pt, rh: [54, 52] as Pt };
const pushA: Pose = { head: [82, 50], neck: [74, 55], hip: [46, 64], le: [74, 71], lh: [74, 88], re: [72, 71], rh: [72, 88], lk: [30, 72], lf: [14, 80], rk: [30, 72], rf: [14, 80] };
const plankA: Pose = { head: [80, 64], neck: [72, 69], hip: [46, 72], le: [72, 87], lh: [84, 87], re: [70, 87], rh: [82, 87], lk: [30, 76], lf: [14, 82], rk: [30, 76], rf: [14, 82] };
const bridgeA: Pose = { head: [14, 84], neck: [22, 85], hip: [46, 86], le: [32, 88], lh: [42, 88], re: [32, 88], rh: [42, 88], lk: [60, 70], lf: [68, 88], rk: [60, 70], rf: [68, 88] };
const crunchA: Pose = { head: [16, 82], neck: [24, 85], hip: [48, 86], le: [20, 76], lh: [14, 80], re: [20, 76], rh: [14, 80], lk: [62, 68], lf: [72, 88], rk: [62, 68], rf: [72, 88] };
const fours = { le: [69, 76] as Pt, lh: [70, 88] as Pt, re: [67, 76] as Pt, rh: [68, 88] as Pt, hip: [40, 64] as Pt, lk: [40, 88] as Pt, lf: [22, 88] as Pt, rk: [40, 88] as Pt, rf: [22, 88] as Pt };
const dogA: Pose = { head: [70, 80], neck: [66, 72], hip: [48, 46], le: [72, 80], lh: [78, 90], re: [71, 80], rh: [77, 90], lk: [38, 68], lf: [28, 90], rk: [38, 68], rf: [28, 90] };
const childA: Pose = { head: [70, 85], neck: [62, 82], mid: [48, 76], hip: [34, 80], le: [74, 86], lh: [88, 88], re: [74, 86], rh: [88, 88], lk: [46, 90], lf: [24, 90], rk: [46, 90], rf: [24, 90] };
const treeA: Pose = { ...stand, le: [44, 36], lh: [50, 38], re: [56, 36], rh: [50, 38], rk: [58, 64], rf: [51, 66] };

export const MOVES = {
  squat: [{ ...stand, le: [58, 30], lh: [68, 30], re: [58, 32], rh: [68, 32] }, { head: [47, 36], neck: [48, 46], hip: [38, 64], le: [58, 47], lh: [68, 46], re: [58, 49], rh: [68, 48], lk: [54, 70], lf: [48, 90], rk: [56, 72], rf: [52, 90] }],
  jumping_jack: [stand, { ...stand, le: [40, 18], lh: [34, 7], re: [60, 18], rh: [66, 7], lk: [43, 71], lf: [37, 90], rk: [57, 71], rf: [63, 90] }],
  lunge: [{ ...stand, ...hips }, { head: [50, 31], neck: [50, 41], hip: [50, 63], le: [45, 54], lh: [47, 63], re: [55, 54], rh: [53, 63], lk: [64, 72], lf: [64, 90], rk: [42, 84], rf: [30, 89] }],
  pushup: [pushA, { head: [82, 70], neck: [74, 75], hip: [46, 79], le: [64, 76], lh: [74, 88], re: [62, 76], rh: [72, 88], lk: [30, 81], lf: [14, 84], rk: [30, 81], rf: [14, 84] }],
  plank: [plankA, { ...plankA, head: [80, 62], hip: [46, 69] }],
  bridge: [bridgeA, { ...bridgeA, hip: [46, 70], lk: [62, 64], rk: [62, 64] }],
  crunch: [crunchA, { ...crunchA, head: [30, 68], neck: [34, 75], le: [32, 64], lh: [26, 68], re: [32, 64], rh: [26, 68] }],
  side_leg_raise: [{ ...stand, ...hips }, { ...stand, ...hips, rk: [60, 70], rf: [70, 86] }],
  cat_cow: [{ ...fours, head: [76, 58], neck: [68, 64], mid: [54, 72] }, { ...fours, head: [74, 76], neck: [68, 68], mid: [54, 54] }],
  downward_dog: [dogA, { ...dogA, lk: [42, 72], lf: [30, 88] }],
  warrior: [{ head: [50, 22], neck: [50, 32], hip: [50, 56], le: [44, 44], lh: [43, 56], re: [56, 44], rh: [57, 56], lk: [40, 73], lf: [30, 90], rk: [62, 73], rf: [72, 90] }, { head: [48, 26], neck: [50, 36], hip: [50, 60], le: [36, 36], lh: [22, 36], re: [64, 36], rh: [78, 36], lk: [34, 72], lf: [28, 90], rk: [64, 75], rf: [76, 90] }],
  child_pose: [childA, { ...childA, mid: [48, 73], hip: [34, 78] }],
  tree: [treeA, { ...treeA, le: [44, 16], lh: [50, 6], re: [56, 16], rh: [50, 6] }],
  march: [{ ...stand, lk: [43, 60], lf: [44, 76], re: [58, 36], rh: [62, 44] }, { ...stand, rk: [57, 60], rf: [56, 76], le: [42, 36], lh: [38, 44] }],
  stretch: [stand, { ...stand, head: [46, 18], neck: [48, 28], le: [44, 16], lh: [40, 6], re: [54, 16], rh: [48, 4] }],
} satisfies Record<string, [Pose, Pose]>;

export type Move = keyof typeof MOVES;
export const MOVE_IDS = Object.keys(MOVES) as Move[];

const RULES: [RegExp, Move][] = [
  [/polichinelo|jumping/i, "jumping_jack"],
  [/afundo|avan[çc]o|lunge|passada/i, "lunge"],
  [/agacha|squat|sum[oô]/i, "squat"],
  [/flex[aã]o|push/i, "pushup"],
  [/prancha|plank/i, "plank"],
  [/ponte|bridge|eleva[çc][aã]o p[eé]lvica|eleva[çc][aã]o de quadril/i, "bridge"],
  [/abdominal|crunch|bicicleta/i, "crunch"],
  [/lateral.*perna|perna.*lateral|abdu[çc]/i, "side_leg_raise"],
  [/gato|vaca|cat|cow/i, "cat_cow"],
  [/cachorro|dog/i, "downward_dog"],
  [/guerreir|warrior/i, "warrior"],
  [/crian[çc]a|child|balasana/i, "child_pose"],
  [/[aá]rvore|tree/i, "tree"],
  [/marcha|corrida|skipping|joelho alto|caminhada/i, "march"],
];

/** Picks the animation for an exercise: the AI's choice when valid, otherwise from its name. */
export function moveFor(name: string, move?: string): Move {
  if (move && move in MOVES) return move as Move;
  return RULES.find(([re]) => re.test(name))?.[1] ?? "stretch";
}
