import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Bell, ChevronLeft, ChevronRight, MapPin, Trash2 } from "lucide-react";
import { toast } from "sonner";
import type { AgendaEvent, AgendaTask } from "@/lib/agenda-items";

export const Route = createFileRoute("/_authenticated/agenda")({
  head: () => ({
    meta: [
      { title: "Agenda e tarefas — Três Marias" },
      { name: "description", content: "Calendário com seus compromissos e tarefas do dia." },
      { property: "og:title", content: "Agenda e tarefas — Três Marias" },
      { property: "og:description", content: "Calendário com seus compromissos e tarefas do dia." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AgendaPage,
});

const pad = (n: number) => String(n).padStart(2, "0");
const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

function AgendaPage() {
  const { user } = useAuth();
  const { t, locale } = useI18n();
  const loc = locale === "pt" ? "pt-BR" : "en-US";
  const [events, setEvents] = useState<AgendaEvent[]>([]);
  const [tasks, setTasks] = useState<AgendaTask[]>([]);
  const [month, setMonth] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); });
  const [day, setDay] = useState<string | null>(null);
  const [evTitle, setEvTitle] = useState("");
  const [evTime, setEvTime] = useState("09:00");
  const [evLoc, setEvLoc] = useState("");
  const [taskTitle, setTaskTitle] = useState("");
  const [taskTime, setTaskTime] = useState("");

  async function load() {
    if (!user) return;
    const [e, tk] = await Promise.all([
      supabase.from("agenda_events").select("*").eq("user_id", user.id).order("start_at"),
      supabase.from("tasks").select("*").eq("user_id", user.id).order("due_time", { nullsFirst: false }).order("created_at"),
    ]);
    setEvents((e.data ?? []) as AgendaEvent[]);
    setTasks((tk.data ?? []) as AgendaTask[]);
  }
  useEffect(() => { load(); }, [user]);

  const byDay = useMemo(() => {
    const m: Record<string, { ev: AgendaEvent[]; tk: AgendaTask[] }> = {};
    const get = (k: string) => (m[k] ??= { ev: [], tk: [] });
    events.forEach((e) => get(ymd(new Date(e.start_at))).ev.push(e));
    tasks.forEach((x) => x.due_date && get(x.due_date).tk.push(x));
    return m;
  }, [events, tasks]);

  const cells = useMemo(() => {
    const first = month.getDay();
    const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
    const out: (Date | null)[] = Array(first).fill(null);
    for (let i = 1; i <= days; i++) out.push(new Date(month.getFullYear(), month.getMonth(), i));
    return out;
  }, [month]);

  const weekdays = Array.from({ length: 7 }, (_, i) => new Date(2026, 1, 1 + i).toLocaleDateString(loc, { weekday: "short" }));
  const today = ymd(new Date());
  const sel = day ? byDay[day] ?? { ev: [], tk: [] } : null;
  const undated = tasks.filter((x) => !x.due_date);

  async function addEvent(e: React.FormEvent) {
    e.preventDefault();
    if (!user || !day || !evTitle) return;
    const { error } = await supabase.from("agenda_events").insert({
      user_id: user.id, title: evTitle, start_at: new Date(`${day}T${evTime || "09:00"}`).toISOString(), location: evLoc || null,
    });
    if (error) return toast.error(error.message);
    setEvTitle(""); setEvLoc(""); load();
  }
  async function addTask(e: React.FormEvent) {
    e.preventDefault();
    if (!user || !day || !taskTitle) return;
    const { error } = await supabase.from("tasks").insert({ user_id: user.id, title: taskTitle, due_date: day, due_time: taskTime || null });
    if (error) return toast.error(error.message);
    setTaskTitle(""); setTaskTime(""); load();
  }
  async function toggle(x: AgendaTask) {
    const { error } = await supabase.from("tasks").update({ completed: !x.completed, completed_at: !x.completed ? new Date().toISOString() : null }).eq("id", x.id);
    if (error) return toast.error(error.message);
    load();
  }
  async function del(table: "tasks" | "agenda_events", id: string) {
    const { error } = await supabase.from(table).delete().eq("id", id);
    if (error) return toast.error(error.message);
    load();
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-3xl">{t("agenda.title")}</h1>
        <p className="text-sm text-muted-foreground">{t("agenda.subtitle")}</p>
      </header>

      <section className="surface-card p-4 sm:p-6">
        <div className="flex items-center justify-between mb-4">
          <Button variant="ghost" size="icon" aria-label="prev" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}><ChevronLeft className="h-4 w-4" /></Button>
          <h2 className="font-display text-xl capitalize">{month.toLocaleDateString(loc, { month: "long", year: "numeric" })}</h2>
          <Button variant="ghost" size="icon" aria-label="next" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}><ChevronRight className="h-4 w-4" /></Button>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center text-xs text-muted-foreground mb-1">
          {weekdays.map((w) => <div key={w} className="capitalize">{w.replace(".", "")}</div>)}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {cells.map((d, i) => {
            if (!d) return <div key={i} />;
            const k = ymd(d); const info = byDay[k];
            const pending = info?.tk.filter((x) => !x.completed).length ?? 0;
            return (
              <button key={k} onClick={() => setDay(k)}
                className={`min-h-16 sm:min-h-20 rounded-lg border p-1.5 text-left transition hover:bg-accent ${k === today ? "border-primary" : "border-border"}`}>
                <div className={`text-sm ${k === today ? "font-semibold text-primary" : ""}`}>{d.getDate()}</div>
                <div className="mt-1 space-y-0.5">
                  {info?.ev.slice(0, 2).map((e) => <div key={e.id} className="truncate rounded bg-primary/15 px-1 text-[10px] text-primary">{e.title}</div>)}
                  {(info?.ev.length ?? 0) > 2 && <div className="text-[10px] text-muted-foreground">+{info!.ev.length - 2}</div>}
                  {pending > 0 && <div className="text-[10px] text-muted-foreground">☐ {pending}</div>}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {undated.length > 0 && (
        <section className="space-y-2">
          <h2 className="font-display text-xl">{t("tasks.title")}</h2>
          {undated.map((x) => (
            <TaskRow key={x.id} task={x} onToggle={toggle} onDelete={(id) => del("tasks", id)} />
          ))}
        </section>
      )}

      <Dialog open={!!day} onOpenChange={(o) => !o && setDay(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-display capitalize">
              {day && new Date(`${day}T12:00`).toLocaleDateString(loc, { weekday: "long", day: "numeric", month: "long" })}
            </DialogTitle>
          </DialogHeader>
          {sel && (
            <div className="space-y-5">
              <div className="space-y-2">
                <h3 className="text-sm font-medium flex items-center gap-1"><Bell className="h-4 w-4" /> {t("agenda.events")}</h3>
                {sel.ev.length === 0 && <p className="text-xs text-muted-foreground">{t("agenda.empty")}</p>}
                {sel.ev.map((e) => (
                  <div key={e.id} className="rounded-lg border border-primary/40 bg-primary/10 p-3 flex justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-medium">{e.title}</div>
                      <div className="text-xs text-muted-foreground">
                        {new Date(e.start_at).toLocaleTimeString(loc, { hour: "2-digit", minute: "2-digit" })}
                        {e.location && <span className="inline-flex items-center gap-0.5 ml-2"><MapPin className="h-3 w-3" />{e.location}</span>}
                      </div>
                    </div>
                    <Button variant="ghost" size="icon" aria-label={t("common.delete")} onClick={() => del("agenda_events", e.id)}><Trash2 className="h-4 w-4" /></Button>
                  </div>
                ))}
                <form onSubmit={addEvent} className="flex flex-wrap gap-2">
                  <Input className="flex-1 min-w-32" placeholder={t("agenda.new")} value={evTitle} onChange={(e) => setEvTitle(e.target.value)} />
                  <Input className="w-28" type="time" value={evTime} onChange={(e) => setEvTime(e.target.value)} />
                  <Input className="flex-1 min-w-24" placeholder={t("agenda.location")} value={evLoc} onChange={(e) => setEvLoc(e.target.value)} />
                  <Button type="submit" size="sm" className="rounded-full gradient-primary">+</Button>
                </form>
              </div>
              <div className="space-y-2">
                <h3 className="text-sm font-medium">{t("tasks.title")}</h3>
                {sel.tk.length === 0 && <p className="text-xs text-muted-foreground">{t("tasks.empty")}</p>}
                {sel.tk.map((x) => <TaskRow key={x.id} task={x} onToggle={toggle} onDelete={(id) => del("tasks", id)} />)}
                <form onSubmit={addTask} className="flex gap-2">
                  <Input placeholder={t("tasks.new")} value={taskTitle} onChange={(e) => setTaskTitle(e.target.value)} />
                  <Input className="w-28" type="time" aria-label="Horário da tarefa" value={taskTime} onChange={(e) => setTaskTime(e.target.value)} />
                  <Button type="submit" size="sm" className="rounded-full gradient-primary">+</Button>
                </form>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function TaskRow({ task, onToggle, onDelete }: { task: AgendaTask; onToggle: (t: AgendaTask) => void; onDelete: (id: string) => void }) {
  return (
    <div className="surface-card p-3 flex items-center gap-3">
      <Checkbox aria-label={task.title} checked={task.completed} onCheckedChange={() => onToggle(task)} />
      <span className={`flex-1 min-w-0 break-words ${task.completed ? "line-through text-muted-foreground" : ""}`}>{task.title}</span>
      {task.due_time && <span className="text-xs text-muted-foreground shrink-0">{task.due_time.slice(0, 5)}</span>}
      <Button variant="ghost" size="icon" aria-label="delete" onClick={() => onDelete(task.id)} className="text-muted-foreground"><Trash2 className="h-4 w-4" /></Button>
    </div>
  );
}
