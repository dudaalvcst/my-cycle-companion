import { useRef, useState } from "react";
import { Minus, Plus, X } from "lucide-react";

export type Placed = { id: string; x: number; y: number; w: number };
type Img = { id: string; url?: string; name: string };

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** Free collage: pieces can be dragged anywhere and resized; positions are % of the board. */
export function CollageBoard({ layout, items, onChange, readOnly }: {
  layout: Placed[]; items: Record<string, Img>; onChange?: (l: Placed[]) => void; readOnly?: boolean;
}) {
  const board = useRef<HTMLDivElement>(null);
  const [sel, setSel] = useState<string | null>(null);
  const drag = useRef<{ id: string; kind: "move" | "size"; sx: number; sy: number; start: Placed } | null>(null);
  const update = (id: string, patch: Partial<Placed>) => onChange?.(layout.map((p) => (p.id === id ? { ...p, ...patch } : p)));

  function down(e: React.PointerEvent, p: Placed, kind: "move" | "size") {
    if (readOnly) return;
    e.stopPropagation(); e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    drag.current = { id: p.id, kind, sx: e.clientX, sy: e.clientY, start: p };
    setSel(p.id);
    onChange?.([...layout.filter((q) => q.id !== p.id), p]); // bring to front
  }
  function move(e: React.PointerEvent) {
    const dr = drag.current, el = board.current;
    if (!dr || !el) return;
    const dx = ((e.clientX - dr.sx) / el.clientWidth) * 100, dy = ((e.clientY - dr.sy) / el.clientHeight) * 100;
    if (dr.kind === "move") update(dr.id, { x: clamp(dr.start.x + dx, -20, 95), y: clamp(dr.start.y + dy, -20, 95) });
    else update(dr.id, { w: clamp(dr.start.w + dx, 8, 100) });
  }
  const up = () => { drag.current = null; };

  return (
    <div ref={board} onPointerDown={() => setSel(null)}
      className="relative w-full aspect-[3/4] overflow-hidden rounded-xl border border-border bg-gradient-to-b from-card to-muted touch-none select-none">
      {layout.length === 0 && <p className="absolute inset-0 grid place-items-center p-6 text-center text-sm text-muted-foreground">Toque nas peças acima para colocá-las aqui.</p>}
      {layout.map((p) => {
        const it = items[p.id];
        if (!it) return null;
        const on = sel === p.id && !readOnly;
        return (
          <div key={p.id} style={{ left: `${p.x}%`, top: `${p.y}%`, width: `${p.w}%` }}
            className={`absolute ${readOnly ? "" : "cursor-grab active:cursor-grabbing"} ${on ? "outline-2 outline-dashed outline-primary" : ""}`}
            onPointerDown={(e) => down(e, p, "move")} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
            <img src={it.url} alt={it.name || "Peça"} draggable={false} className="w-full h-auto drop-shadow-md pointer-events-none" />
            {on && (
              <>
                <span onPointerDown={(e) => down(e, p, "size")} onPointerMove={move} onPointerUp={up}
                  aria-label="Redimensionar" className="absolute -bottom-2 -right-2 h-5 w-5 rounded-full border-2 border-background bg-primary cursor-nwse-resize" />
                <div className="absolute -top-9 left-1/2 -translate-x-1/2 flex gap-1 rounded-full bg-background/95 p-1 shadow-md" onPointerDown={(e) => e.stopPropagation()}>
                  <button aria-label="Diminuir" onClick={() => update(p.id, { w: clamp(p.w - 5, 8, 100) })} className="rounded-full p-1 hover:bg-accent"><Minus className="h-3.5 w-3.5" /></button>
                  <button aria-label="Aumentar" onClick={() => update(p.id, { w: clamp(p.w + 5, 8, 100) })} className="rounded-full p-1 hover:bg-accent"><Plus className="h-3.5 w-3.5" /></button>
                  <button aria-label="Tirar da colagem" onClick={() => onChange?.(layout.filter((q) => q.id !== p.id))} className="rounded-full p-1 hover:bg-accent"><X className="h-3.5 w-3.5" /></button>
                </div>
              </>
            )}
          </div>
        );
      })}
    </div>
  );
}
