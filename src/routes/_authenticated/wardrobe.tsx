import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Camera, Upload, Trash2, Save } from "lucide-react";
import { toast } from "sonner";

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
type Doll = { skin: string; hair: string; hairStyle: "long" | "short" | "bun" };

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
  const [doll, setDoll] = useState<Doll>({ skin: SKINS[1], hair: HAIRS[1], hairStyle: "long" });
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
    const path = `${user.id}/${crypto.randomUUID()}-${f.name.replace(/[^\w.]/g, "")}`;
    const up = await supabase.storage.from("wardrobe").upload(path, f, { contentType: f.type });
    if (up.error) { setBusy(false); return toast.error("Não foi possível enviar a foto."); }
    const { error } = await supabase.from("wardrobe_items").insert({ user_id: user.id, name, category: cat, image_path: path });
    setBusy(false);
    if (error) return toast.error(error.message);
    setName(""); toast.success("Peça guardada!"); load();
  }

  async function removeItem(x: Item) {
    await supabase.storage.from("wardrobe").remove([x.image_path]);
    await supabase.from("wardrobe_items").delete().eq("id", x.id);
    setPicked((p) => p.filter((i) => i !== x.id)); load();
  }

  async function saveLook() {
    if (!user || !picked.length) return;
    const { error } = await supabase.from("outfits").insert({ user_id: user.id, name: lookName || "Meu look", mode, item_ids: picked, doll });
    if (error) return toast.error(error.message);
    setLookName(""); toast.success("Look salvo!"); load();
  }

  const byId = useMemo(() => Object.fromEntries(items.map((i) => [i.id, i])), [items]);
  const shown = filter === "all" ? items : items.filter((i) => i.category === filter);
  const pickedItems = picked.map((id) => byId[id]).filter(Boolean);
  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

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
        {mode === "collage" ? <Collage items={pickedItems} /> : <DollView doll={doll} items={pickedItems} />}
        {mode === "doll" && (
          <div className="space-y-2 text-sm">
            <div className="flex flex-wrap items-center gap-2">Pele: {SKINS.map((c) => <button key={c} aria-label={`Pele ${c}`} onClick={() => setDoll({ ...doll, skin: c })} className={`h-7 w-7 rounded-full border-2 ${doll.skin === c ? "border-primary" : "border-border"}`} style={{ background: c }} />)}</div>
            <div className="flex flex-wrap items-center gap-2">Cabelo: {HAIRS.map((c) => <button key={c} aria-label={`Cabelo ${c}`} onClick={() => setDoll({ ...doll, hair: c })} className={`h-7 w-7 rounded-full border-2 ${doll.hair === c ? "border-primary" : "border-border"}`} style={{ background: c }} />)}</div>
            <div className="flex flex-wrap gap-2">Penteado: {(["long", "short", "bun"] as const).map((h) => <button key={h} onClick={() => setDoll({ ...doll, hairStyle: h })} className={`rounded-full border px-3 py-0.5 ${doll.hairStyle === h ? "bg-primary text-primary-foreground border-primary" : "border-border"}`}>{h === "long" ? "Longo" : h === "short" ? "Curto" : "Coque"}</button>)}</div>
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
                      <Button size="sm" variant="ghost" onClick={() => { setPicked(o.item_ids); setMode(o.mode as "collage" | "doll"); if (o.doll?.skin) setDoll(o.doll); }}>Abrir</Button>
                      <Button size="icon" variant="ghost" aria-label="Excluir look" onClick={async () => { await supabase.from("outfits").delete().eq("id", o.id); load(); }}><Trash2 className="h-4 w-4" /></Button>
                    </div>
                  </div>
                  {o.mode === "doll" && o.doll?.skin ? <DollView doll={o.doll} items={its} small /> : <Collage items={its} small />}
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}

function Collage({ items, small }: { items: Item[]; small?: boolean }) {
  if (!items.length) return <p className="text-sm text-muted-foreground">Escolha peças acima.</p>;
  return (
    <div className={`columns-2 sm:columns-3 gap-2 ${small ? "max-h-64 overflow-hidden" : ""}`}>
      {items.map((x, i) => (
        <img key={x.id} src={x.url} alt={x.name} className={`mb-2 w-full rounded-xl object-cover shadow-sm ${i % 3 === 0 ? "aspect-[3/4]" : i % 3 === 1 ? "aspect-square" : "aspect-[4/5]"}`} />
      ))}
    </div>
  );
}

const ZONES: Record<string, React.CSSProperties> = {
  top: { top: "24%", left: "28%", width: "44%", height: "24%" },
  outer: { top: "23%", left: "22%", width: "56%", height: "28%" },
  dress: { top: "24%", left: "26%", width: "48%", height: "42%" },
  bottom: { top: "46%", left: "30%", width: "40%", height: "36%" },
  shoes: { top: "86%", left: "30%", width: "40%", height: "10%" },
  accessory: { top: "8%", left: "62%", width: "22%", height: "14%" },
};
const ORDER = ["bottom", "dress", "top", "outer", "shoes", "accessory"];

function DollView({ doll, items, small }: { doll: Doll; items: Item[]; small?: boolean }) {
  const sorted = [...items].sort((a, b) => ORDER.indexOf(a.category) - ORDER.indexOf(b.category));
  return (
    <div className={`relative mx-auto ${small ? "h-64" : "h-96"} aspect-[1/2]`}>
      <svg viewBox="0 0 100 200" className="absolute inset-0 h-full w-full">
        {doll.hairStyle === "long" && <path d="M34 22 Q50 2 66 22 L70 62 Q50 70 30 62 Z" fill={doll.hair} />}
        <rect x="45" y="34" width="10" height="10" fill={doll.skin} />
        <circle cx="50" cy="24" r="14" fill={doll.skin} />
        {doll.hairStyle !== "long" && <path d="M36 22 Q50 4 64 22 Q58 14 50 14 Q42 14 36 22 Z" fill={doll.hair} />}
        {doll.hairStyle === "short" && <path d="M35 22 Q34 34 38 36 L38 22 Z M65 22 Q66 34 62 36 L62 22 Z" fill={doll.hair} />}
        {doll.hairStyle === "bun" && <circle cx="50" cy="8" r="7" fill={doll.hair} />}
        <circle cx="45" cy="25" r="1.3" fill="#3b2a2a" /><circle cx="55" cy="25" r="1.3" fill="#3b2a2a" />
        <path d="M46 31 Q50 33 54 31" stroke="#b05a6a" strokeWidth="1" fill="none" />
        <path d="M36 46 Q50 42 64 46 L62 96 L38 96 Z" fill={doll.skin} />
        <path d="M36 48 L26 92 L31 93 L40 56 Z M64 48 L74 92 L69 93 L60 56 Z" fill={doll.skin} />
        <path d="M39 94 L42 176 L48 176 L50 100 L52 176 L58 176 L61 94 Z" fill={doll.skin} />
      </svg>
      {sorted.map((x) => (
        <img key={x.id} src={x.url} alt={x.name} className="absolute object-contain rounded-md" style={ZONES[x.category] ?? ZONES.top} />
      ))}
    </div>
  );
}
