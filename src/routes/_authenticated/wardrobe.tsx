import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Camera, Upload, Trash2, Save } from "lucide-react";
import { toast } from "sonner";
import { CollageBoard, type Placed } from "@/components/collage-board";
import { cutoutPng } from "@/lib/cutout";

export const Route = createFileRoute("/_authenticated/wardrobe")({
  head: () => ({ meta: [
    { title: "Guarda-roupa — Três Marias" },
    { name: "description", content: "Guarde fotos das suas peças e monte looks." },
    { property: "og:title", content: "Guarda-roupa — Três Marias" },
    { property: "og:description", content: "Guarde fotos das suas peças e monte looks." },
  ] }),
  component: WardrobePage,
});

type Item = { id: string; name: string; category: string; image_path: string; url?: string };
type Outfit = { id: string; name: string; mode: string; item_ids: string[]; doll: Doll };
type Hair = "straight" | "bob" | "pixie" | "wavy" | "curlyLong" | "curlyShort" | "afro" | "braids" | "bun" | "ponytail";
type Doll = { skin: string; hair: string; hairStyle: Hair; layout?: Placed[] };
const HAIR_STYLES: { id: Hair; label: string }[] = [
  { id: "straight", label: "Liso longo" }, { id: "bob", label: "Chanel" }, { id: "pixie", label: "Pixie" },
  { id: "wavy", label: "Ondulado" }, { id: "curlyLong", label: "Cacheado longo" }, { id: "curlyShort", label: "Cacheado curto" },
  { id: "afro", label: "Black power" }, { id: "braids", label: "Tranças" }, { id: "bun", label: "Coque" }, { id: "ponytail", label: "Rabo de cavalo" },
];

const CATS: { id: string; label: string }[] = [
  { id: "top", label: "Blusas" }, { id: "bottom", label: "Calças e saias" }, { id: "dress", label: "Vestidos" },
  { id: "outer", label: "Casacos" }, { id: "shoes", label: "Sapatos" }, { id: "accessory", label: "Acessórios" },
];
const SKINS = ["#f6d7c3", "#e8b896", "#c68b62", "#8d5a3b", "#5c3a24"];
const HAIRS = ["#2b1d16", "#6b4226", "#c9a26b", "#e7d3a1", "#a23b3b", "#7c5cbf"];

function WardrobePage() {
  const { user } = useAuth();
  const [items, setItems] = useState<Item[]>([]);
  const [outfits, setOutfits] = useState<Outfit[]>([]);
  const [cat, setCat] = useState("top");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [filter, setFilter] = useState("all");
  const [mode, setMode] = useState<"collage" | "doll">("collage");
  const [picked, setPicked] = useState<string[]>([]);
  const [doll, setDoll] = useState<Doll>({ skin: SKINS[1], hair: HAIRS[1], hairStyle: "wavy" });
  const [layout, setLayout] = useState<Placed[]>([]);
  const [lookName, setLookName] = useState("");
  const camRef = useRef<HTMLInputElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  async function load() {
    if (!user) return;
    const [{ data: it }, { data: of }] = await Promise.all([
      supabase.from("wardrobe_items").select("*").eq("user_id", user.id).order("created_at", { ascending: false }),
      supabase.from("outfits").select("*").eq("user_id", user.id).order("created_at", { ascending: false }),
    ]);
    const list = (it ?? []) as Item[];
    if (list.length) {
      const { data: signed } = await supabase.storage.from("wardrobe").createSignedUrls(list.map((x) => x.image_path), 3600);
      signed?.forEach((s, i) => { list[i].url = s.signedUrl ?? undefined; });
    }
    setItems(list);
    setOutfits((of ?? []) as unknown as Outfit[]);
  }
  useEffect(() => { load(); }, [user]);

  async function upload(f: File | undefined) {
    if (!user || !f) return;
    setBusy(true);
    let blob: Blob = f;
    try { blob = await cutoutPng(f); } catch { /* keep original */ }
    const path = `${user.id}/${crypto.randomUUID()}.png`;
    const up = await supabase.storage.from("wardrobe").upload(path, blob, { contentType: blob.type || "image/png" });
    if (up.error) { setBusy(false); return toast.error("Não foi possível enviar a foto."); }
    const { error } = await supabase.from("wardrobe_items").insert({ user_id: user.id, name, category: cat, image_path: path });
    setBusy(false);
    if (error) return toast.error(error.message);
    setName(""); toast.success("Peça guardada!"); load();
  }

  async function removeItem(x: Item) {
    await supabase.storage.from("wardrobe").remove([x.image_path]);
    await supabase.from("wardrobe_items").delete().eq("id", x.id);
    setPicked((p) => p.filter((i) => i !== x.id)); setLayout((l) => l.filter((q) => q.id !== x.id)); load();
  }

  async function saveLook() {
    if (!user || !picked.length) return;
    const { error } = await supabase.from("outfits").insert({ user_id: user.id, name: lookName || "Meu look", mode, item_ids: picked, doll: { ...doll, layout } });
    if (error) return toast.error(error.message);
    setLookName(""); toast.success("Look salvo!"); load();
  }

  const byId = useMemo(() => Object.fromEntries(items.map((i) => [i.id, i])), [items]);
  const shown = filter === "all" ? items : items.filter((i) => i.category === filter);
  const pickedItems = picked.map((id) => byId[id]).filter(Boolean);
  const toggle = (id: string) => {
    const on = picked.includes(id);
    setPicked((p) => (on ? p.filter((x) => x !== id) : [...p, id]));
    setLayout((l) => (on ? l.filter((q) => q.id !== id) : [...l, { id, x: 10 + (l.length * 12) % 50, y: 8 + (l.length * 15) % 55, w: 40 }]));
  };
  const defaultLayout = (ids: string[]): Placed[] => ids.map((id, i) => ({ id, x: 8 + (i % 2) * 45, y: 5 + Math.floor(i / 2) * 30, w: 42 }));

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-3xl">Guarda-roupa digital</h1>
        <p className="text-sm text-muted-foreground">Fotografe ou envie suas peças e monte looks.</p>
      </header>

      <section className="surface-card p-6 space-y-3">
        <h2 className="font-display text-xl">Nova peça</h2>
        <div className="grid gap-2 sm:grid-cols-2">
          <Input placeholder="Nome (opcional)" value={name} onChange={(e) => setName(e.target.value)} />
          <select aria-label="Categoria" value={cat} onChange={(e) => setCat(e.target.value)} className="h-10 rounded-md border border-input bg-background px-3 text-sm">
            {CATS.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
          </select>
        </div>
        <input ref={camRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => { upload(e.target.files?.[0]); e.target.value = ""; }} />
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => { upload(e.target.files?.[0]); e.target.value = ""; }} />
        <div className="flex flex-wrap gap-2">
          <Button disabled={busy} onClick={() => camRef.current?.click()} className="rounded-full gradient-primary"><Camera className="h-4 w-4 mr-1" /> Tirar foto</Button>
          <Button disabled={busy} variant="outline" onClick={() => fileRef.current?.click()} className="rounded-full"><Upload className="h-4 w-4 mr-1" /> Enviar foto</Button>
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap gap-2">
          {[{ id: "all", label: "Tudo" }, ...CATS].map((c) => (
            <button key={c.id} onClick={() => setFilter(c.id)} className={`rounded-full border px-3 py-1 text-sm ${filter === c.id ? "bg-primary text-primary-foreground border-primary" : "border-border"}`}>{c.label}</button>
          ))}
        </div>
        {shown.length === 0 && <p className="text-sm text-muted-foreground">Nenhuma peça ainda.</p>}
        <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
          {shown.map((x) => (
            <div key={x.id} className={`relative rounded-lg overflow-hidden border-2 ${picked.includes(x.id) ? "border-primary" : "border-transparent"}`}>
              <button onClick={() => toggle(x.id)} aria-label={`Escolher ${x.name || "peça"}`} className="block w-full aspect-square bg-muted">
                {x.url && <img src={x.url} alt={x.name} className="h-full w-full object-cover" />}
              </button>
              <button onClick={() => removeItem(x)} aria-label="Excluir peça" className="absolute top-1 right-1 rounded-full bg-background/80 p-1"><Trash2 className="h-3 w-3" /></button>
            </div>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">Toque nas peças para montar o look.</p>
      </section>

      <section className="surface-card p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-xl">Montar look</h2>
          <div className="flex gap-1 rounded-full border border-border p-1">
            <button onClick={() => setMode("collage")} className={`rounded-full px-3 py-1 text-sm ${mode === "collage" ? "bg-primary text-primary-foreground" : ""}`}>Colagem</button>
            <button onClick={() => setMode("doll")} className={`rounded-full px-3 py-1 text-sm ${mode === "doll" ? "bg-primary text-primary-foreground" : ""}`}>Bonequinha</button>
          </div>
        </div>
        {mode === "collage" ? <CollageBoard layout={layout} items={byId} onChange={setLayout} /> : <DollView doll={doll} items={pickedItems} />}
        {mode === "doll" && (
          <div className="space-y-2 text-sm">
            <div className="flex flex-wrap items-center gap-2">Pele: {SKINS.map((c) => <button key={c} aria-label={`Pele ${c}`} onClick={() => setDoll({ ...doll, skin: c })} className={`h-7 w-7 rounded-full border-2 ${doll.skin === c ? "border-primary" : "border-border"}`} style={{ background: c }} />)}</div>
            <div className="flex flex-wrap items-center gap-2">Cabelo: {HAIRS.map((c) => <button key={c} aria-label={`Cabelo ${c}`} onClick={() => setDoll({ ...doll, hair: c })} className={`h-7 w-7 rounded-full border-2 ${doll.hair === c ? "border-primary" : "border-border"}`} style={{ background: c }} />)}</div>
            <div className="flex flex-wrap gap-2">Penteado: {HAIR_STYLES.map((h) => <button key={h.id} onClick={() => setDoll({ ...doll, hairStyle: h.id })} className={`rounded-full border px-3 py-0.5 ${doll.hairStyle === h.id ? "bg-primary text-primary-foreground border-primary" : "border-border"}`}>{h.label}</button>)}</div>
          </div>
        )}
        <div className="flex gap-2">
          <Input placeholder="Nome do look" value={lookName} onChange={(e) => setLookName(e.target.value)} />
          <Button disabled={!picked.length} onClick={saveLook} className="rounded-full gradient-primary"><Save className="h-4 w-4 mr-1" /> Salvar</Button>
        </div>
      </section>

      {outfits.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-display text-xl">Meus looks</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {outfits.map((o) => {
              const its = o.item_ids.map((id) => byId[id]).filter(Boolean);
              return (
                <div key={o.id} className="surface-card p-4 space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="font-medium">{o.name}</span>
                    <div className="flex gap-1">
                      <Button size="sm" variant="ghost" onClick={() => { setPicked(o.item_ids); setMode(o.mode as "collage" | "doll"); if (o.doll?.skin) setDoll(o.doll); setLayout(o.doll?.layout?.length ? o.doll.layout : defaultLayout(o.item_ids)); }}>Abrir</Button>
                      <Button size="icon" variant="ghost" aria-label="Excluir look" onClick={async () => { await supabase.from("outfits").delete().eq("id", o.id); load(); }}><Trash2 className="h-4 w-4" /></Button>
                    </div>
                  </div>
                  {o.mode === "doll" && o.doll?.skin ? <DollView doll={o.doll} items={its} small /> : <CollageBoard readOnly layout={o.doll?.layout?.length ? o.doll.layout : defaultLayout(o.item_ids)} items={byId} />}
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}

const ZONES: Record<string, React.CSSProperties> = {
  top: { top: "17%", left: "30%", width: "40%", height: "22%" },
  outer: { top: "16%", left: "24%", width: "52%", height: "30%" },
  dress: { top: "17%", left: "26%", width: "48%", height: "45%" },
  bottom: { top: "36%", left: "30%", width: "40%", height: "44%" },
  shoes: { top: "88%", left: "33%", width: "34%", height: "9%" },
  accessory: { top: "4%", left: "64%", width: "22%", height: "13%" },
};
const ORDER = ["bottom", "dress", "top", "outer", "shoes", "accessory"];
const INK = "#3a2f3d";

/** Back hair layer (behind the head). */
function HairBack({ s, c }: { s: Hair; c: string }) {
  const p = { fill: c, stroke: INK, strokeWidth: 0.4, strokeLinejoin: "round" as const };
  switch (s) {
    case "straight": return <path {...p} d="M42 12 Q50 4 58 12 L61 46 Q55 49 50 47 Q45 49 39 46 Z" />;
    case "wavy": return <path {...p} d="M42 12 Q50 4 58 12 Q61 20 59 26 Q62 32 59 38 Q62 44 58 48 Q54 46 50 48 Q46 46 42 48 Q38 44 41 38 Q38 32 41 26 Q39 20 42 12 Z" />;
    case "curlyLong": return <g {...p}>{[[40,18],[60,18],[39,25],[61,25],[40,32],[60,32],[42,38],[58,38],[45,42],[55,42],[50,41]].map(([x,y],i)=><circle key={i} cx={x} cy={y} r={4} />)}</g>;
    case "afro": return <path {...p} d="M50 1 Q60 0 63 7 Q68 10 66 17 Q69 23 63 27 Q58 31 50 29 Q42 31 37 27 Q31 23 34 17 Q32 10 37 7 Q40 0 50 1 Z" />;
    case "braids": return <g {...p}>{[42.5, 57.5].map((x) => <g key={x}>{[22,27,32,37,42].map((y) => <ellipse key={y} cx={x} cy={y} rx={2} ry={2.8} />)}</g>)}</g>;
    case "ponytail": return <path {...p} d="M57 9 Q66 12 63 24 Q61 34 64 42 Q58 40 58 30 Q59 20 55 12 Z" />;
    case "bun": return <circle {...p} cx="50" cy="3.5" r="4" />;
    case "curlyShort": return <g {...p}>{[[42,14],[58,14],[41,20],[59,20],[43,24],[57,24]].map(([x,y],i)=><circle key={i} cx={x} cy={y} r={3.2} />)}</g>;
    default: return null;
  }
}
/** Front hair layer (fringe / crown over the head). */
function HairFront({ s, c }: { s: Hair; c: string }) {
  const p = { fill: c, stroke: INK, strokeWidth: 0.4, strokeLinejoin: "round" as const };
  switch (s) {
    case "bob": return <path {...p} d="M43 13 Q50 4 57 13 Q59 18 58 23 L55 23 Q55 14 50 12 Q45 14 45 23 L42 23 Q41 18 43 13 Z" />;
    case "pixie": return <path {...p} d="M44 13 Q50 5 56.5 12 Q56 15 53 13 Q48 16 44.5 17 Z" />;
    case "afro": return <path {...p} d="M44 13 Q50 8 56 13 Q52 11 50 12 Q47 11 44 13 Z" />;
    case "curlyShort": case "curlyLong": return <g {...p}>{[[45,10],[50,8.5],[55,10]].map(([x,y],i)=><circle key={i} cx={x} cy={y} r={3} />)}</g>;
    default: return <path {...p} d="M44 13 Q50 5 56 13 Q53 10 50 10.5 Q47 10 44 13 Z" />;
  }
}

/** Fashion croquis: elongated line-drawn figure (~9 heads tall) with the chosen pieces over it. */
function DollView({ doll, items, small }: { doll: Doll; items: Item[]; small?: boolean }) {
  const sorted = [...items].sort((a, b) => ORDER.indexOf(a.category) - ORDER.indexOf(b.category));
  const st = { fill: doll.skin, stroke: INK, strokeWidth: 0.45, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
  const hs = (doll.hairStyle as string) === "long" ? "straight" : (doll.hairStyle as string) === "short" ? "bob" : doll.hairStyle;
  return (
    <div className={`relative mx-auto ${small ? "h-64" : "h-[28rem]"} aspect-[1/2]`}>
      <svg viewBox="0 0 100 200" className="absolute inset-0 h-full w-full">
        <HairBack s={hs} c={doll.hair} />
        {/* legs */}
        <path {...st} d="M43 92 Q41 120 43.5 140 Q44 160 45.5 186 L48 186 Q48.5 160 49 140 Q50.5 118 50 96 Z" />
        <path {...st} d="M57 92 Q60 120 57.5 140 Q57 160 55 186 L52.5 186 Q52 160 51.5 140 Q50 118 50 96 Z" />
        <path {...st} d="M45.5 186 L42 190 L48 190 L48 186 Z M55 186 L58.5 190 L52.5 190 L52.5 186 Z" />
        {/* arms */}
        <path {...st} d="M41 33 Q36 50 36 66 Q35 78 37 90 L39 90 Q39 76 40 64 Q41 52 43 40 Z" />
        <path {...st} d="M59 33 Q64 50 64 66 Q65 78 63 90 L61 90 Q61 76 60 64 Q59 52 57 40 Z" />
        {/* torso */}
        <path {...st} d="M47.5 26 L47 30 Q42 31 40.5 34 Q42 46 44.5 58 Q42 70 42 82 Q43 92 50 95 Q57 92 58 82 Q58 70 55.5 58 Q58 46 59.5 34 Q58 31 53 30 L52.5 26 Z" />
        {/* head */}
        <ellipse {...st} cx="50" cy="17" rx="6.2" ry="8" />
        <path d="M46.5 16.5 Q47.5 15.8 48.5 16.5 M51.5 16.5 Q52.5 15.8 53.5 16.5" stroke={INK} strokeWidth="0.35" fill="none" />
        <path d="M48.8 21.5 Q50 22.3 51.2 21.5" stroke="#a0525f" strokeWidth="0.45" fill="none" strokeLinecap="round" />
        <HairFront s={hs} c={doll.hair} />
      </svg>
      {sorted.map((x) => (
        <img key={x.id} src={x.url} alt={x.name} className="absolute object-contain" style={ZONES[x.category] ?? ZONES.top} />
      ))}
    </div>
  );
}
