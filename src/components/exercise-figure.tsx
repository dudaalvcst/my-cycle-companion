import { MOVES, type Move, type Pose, type Pt } from "@/lib/exercise-moves";

const s = (p: Pt) => `${p[0]},${p[1]}`;
const mid = (p: Pose): Pt => p.mid ?? [(p.neck[0] + p.hip[0]) / 2, (p.neck[1] + p.hip[1]) / 2];
const LINES: ((p: Pose) => Pt[])[] = [
  (p) => [p.neck, p.re, p.rh], (p) => [p.hip, p.rk, p.rf],
  (p) => [p.neck, mid(p), p.hip], (p) => [p.hip, p.lk, p.lf], (p) => [p.neck, p.le, p.lh],
];
const anim = { dur: "2.4s", repeatCount: "indefinite", calcMode: "spline", keyTimes: "0;0.5;1", keySplines: "0.45 0 0.55 1;0.45 0 0.55 1" };

export function ExerciseFigure({ move, className = "" }: { move: Move; className?: string }) {
  const [a, b] = MOVES[move];
  return (
    <svg viewBox="0 0 100 100" className={`text-primary ${className}`} role="img" aria-label="Demonstração animada do exercício">
      <line x1="6" y1="92" x2="94" y2="92" stroke="currentColor" strokeOpacity="0.2" strokeWidth="1.5" strokeLinecap="round" />
      <g fill="none" stroke="currentColor" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round">
        {LINES.map((f, i) => {
          const A = f(a).map(s).join(" "), B = f(b).map(s).join(" ");
          return (
            <polyline key={i} points={A} strokeOpacity={i < 2 ? 0.45 : 1}>
              <animate attributeName="points" values={`${A};${B};${A}`} {...anim} />
            </polyline>
          );
        })}
      </g>
      <circle cx={a.head[0]} cy={a.head[1]} r="6" fill="currentColor">
        <animate attributeName="cx" values={`${a.head[0]};${b.head[0]};${a.head[0]}`} {...anim} />
        <animate attributeName="cy" values={`${a.head[1]};${b.head[1]};${a.head[1]}`} {...anim} />
      </circle>
    </svg>
  );
}
