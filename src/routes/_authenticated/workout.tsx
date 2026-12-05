import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { generateWorkout } from "@/lib/workout.functions";
import { Button } from "@/components/ui/button";
import { ExerciseFigure } from "@/components/exercise-figure";
import { moveFor } from "@/lib/exercise-moves";
import { Trash2, Sparkles } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/workout")({
  head: () => ({ meta: [
    { title: "Exercícios e yoga — Três Marias" },
    { name: "description", content: "Treinos e yoga em casa personalizados para seus objetivos." },
    { property: "og:title", content: "Exercícios e yoga — Três Marias" },
    { property: "og:description", content: "Treinos e yoga em casa personalizados para seus objetivos." },
  ] }),
  component: WorkoutPage,
});

type Plan = { title: string; summary: string; warmup: string[]; exercises: { name: string; amount: string; tip: string; move?: string }[]; cooldown: string[] };
type Row = { id: string; goals: string[]; plan: Plan; created_at: string };

const GOALS = ["Emagrecer", "Ganhar força", "Flexibilidade", "Tonificar glúteos", "Abdômen", "Postura", "Reduzir estresse", "Aliviar cólicas", "Melhorar o sono", "Mais energia"];
const LEVELS = ["Iniciante", "Intermediária", "Avançada"];
const STYLES = ["Exercícios", "Yoga", "Misto"];
const MINUTES = [10, 20, 30, 45];

function Chip({ on, children, onClick }: { on: boolean; children: React.ReactNode; onClick: () => void }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick}
      className={`rounded-full border px-3 py-1.5 text-sm transition ${on ? "bg-primary text-primary-foreground border-primary" : "border-border hover:bg-accent"}`}>
      {children}
    </button>
  );
}

function WorkoutPage() {
  const { user } = useAuth();
  const [goals, setGoals] = useState<string[]>([]);
  const [level, setLevel] = useState(LEVELS[0]);
  const [style, setStyle] = useState(STYLES[2]);
  const [minutes, setMinutes] = useState(20);
  const [plans, setPlans] = useState<Row[]>([]);
  const gen = useServerFn(generateWorkout);

  async function load() {
    if (!user) return;
    const { data } = await supabase.from("workout_plans").select("id, goals, plan, created_at").eq("user_id", user.id).order("created_at", { ascending: false });
    setPlans((data ?? []) as unknown as Row[]);
  }
  useEffect(() => { load(); }, [user]);

  const m = useMutation({
    mutationFn: () => gen({ data: { goals, level, minutes, style } }),
    onSuccess: (row) => setPlans((p) => [row as Row, ...p]),
    onError: () => toast.error("Não foi possível criar o treino agora. Tente de novo."),
  });

  async function remove(id: string) {
    await supabase.from("workout_plans").delete().eq("id", id);
    setPlans((p) => p.filter((x) => x.id !== id));
  }

  const toggle = (g: string) => setGoals((s) => (s.includes(g) ? s.filter((x) => x !== g) : [...s, g]));

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-3xl">Exercícios e yoga</h1>
        <p className="text-sm text-muted-foreground">Escolha o que você quer alcançar e receba um treino para fazer em casa.</p>
      </header>

      <section className="surface-card p-6 space-y-4">
        <div><p className="text-sm font-medium mb-2">Resultados esperados</p>
          <div className="flex flex-wrap gap-2">{GOALS.map((g) => <Chip key={g} on={goals.includes(g)} onClick={() => toggle(g)}>{g}</Chip>)}</div></div>
        <div><p className="text-sm font-medium mb-2">Estilo</p>
          <div className="flex flex-wrap gap-2">{STYLES.map((g) => <Chip key={g} on={style === g} onClick={() => setStyle(g)}>{g}</Chip>)}</div></div>
        <div><p className="text-sm font-medium mb-2">Nível</p>
          <div className="flex flex-wrap gap-2">{LEVELS.map((g) => <Chip key={g} on={level === g} onClick={() => setLevel(g)}>{g}</Chip>)}</div></div>
        <div><p className="text-sm font-medium mb-2">Duração</p>
          <div className="flex flex-wrap gap-2">{MINUTES.map((g) => <Chip key={g} on={minutes === g} onClick={() => setMinutes(g)}>{g} min</Chip>)}</div></div>
        <Button disabled={!goals.length || m.isPending} onClick={() => m.mutate()} className="rounded-full gradient-primary">
          <Sparkles className="h-4 w-4 mr-1" /> {m.isPending ? "Criando seu treino…" : "Criar meu treino"}
        </Button>
      </section>

      {plans.map((r) => (
        <article key={r.id} className="surface-card p-6 space-y-3">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
            <div className="min-w-0">
              <h2 className="font-display text-xl">{r.plan.title}</h2>
              <p className="text-xs text-muted-foreground">{r.goals.join(" · ")}</p>
            </div>
            <Button variant="ghost" size="icon" aria-label="Excluir treino" onClick={() => remove(r.id)}><Trash2 className="h-4 w-4" /></Button>
          </div>
          <p className="text-sm">{r.plan.summary}</p>
          <div><p className="text-sm font-medium">Aquecimento</p><ul className="list-disc pl-5 text-sm text-muted-foreground">{r.plan.warmup.map((w, i) => <li key={i}>{w}</li>)}</ul></div>
          <div className="space-y-2"><p className="text-sm font-medium">Treino</p>
            {r.plan.exercises.map((e, i) => (
              <div key={i} className="grid grid-cols-[5rem_minmax(0,1fr)] gap-3 items-center rounded-lg border border-border p-3">
                <ExerciseFigure move={moveFor(e.name, e.move)} className="h-20 w-20 rounded-md bg-accent/40" />
                <div className="min-w-0">
                  <div className="flex justify-between gap-2"><span className="font-medium min-w-0">{e.name}</span><span className="text-sm text-primary shrink-0">{e.amount}</span></div>
                  <p className="text-xs text-muted-foreground mt-1">{e.tip}</p>
                </div>
              </div>
            ))}</div>
          <div><p className="text-sm font-medium">Relaxamento</p><ul className="list-disc pl-5 text-sm text-muted-foreground">{r.plan.cooldown.map((w, i) => <li key={i}>{w}</li>)}</ul></div>
        </article>
      ))}
    </div>
  );
}
