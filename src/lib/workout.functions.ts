import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { MOVE_IDS } from "./exercise-moves";

const Input = z.object({
  goals: z.array(z.string().min(1).max(60)).min(1).max(8),
  level: z.string().max(30),
  minutes: z.number().int().min(5).max(90),
  style: z.string().max(30),
});

const schema = {
  type: "object",
  additionalProperties: false,
  required: ["title", "summary", "warmup", "exercises", "cooldown"],
  properties: {
    title: { type: "string" },
    summary: { type: "string" },
    warmup: { type: "array", items: { type: "string" } },
    exercises: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["name", "amount", "tip", "move"],
        properties: { name: { type: "string" }, amount: { type: "string" }, tip: { type: "string" }, move: { type: "string", enum: MOVE_IDS } },
      },
    },
    cooldown: { type: "array", items: { type: "string" } },
  },
};

export const generateWorkout = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => Input.parse(d))
  .handler(async ({ data, context }) => {
    const { streamResponse } = await import("@lovable.dev/ai-gateway");
    const stream = await streamResponse({
      model: "openai/gpt-6-astra",
      instructions:
        "Você é uma personal trainer e instrutora de yoga. Crie treinos seguros para fazer em casa, sem equipamentos, em português do Brasil. Para cada exercício, escolha em move a animação mais parecida com o movimento. Responda só no formato pedido.",
      input: `Objetivos: ${data.goals.join(", ")}. Nível: ${data.level}. Duração: ${data.minutes} minutos. Estilo: ${data.style}.`,
      text: { format: { type: "json_schema", name: "workout", schema, strict: true } },
    });
    let text = "";
    for await (const ev of stream) {
      if (ev.type === "response.output_text.delta") text += ev.delta;
    }
    const plan = JSON.parse(text) as {
      title: string; summary: string; warmup: string[];
      exercises: { name: string; amount: string; tip: string; move: string }[]; cooldown: string[];
    };
    const { data: row, error } = await context.supabase
      .from("workout_plans")
      .insert({ user_id: context.userId, goals: data.goals, plan })
      .select("id, goals, plan, created_at")
      .single();
    if (error) throw new Error(error.message);
    return row as { id: string; goals: string[]; plan: typeof plan; created_at: string };
  });
