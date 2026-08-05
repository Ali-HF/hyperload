import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generateJson, GeminiError, geminiConfigured } from "@/lib/gemini";
import { buildAiContext } from "@/lib/ai-context";
import { splitPlanPrompt, type SplitIntake, type SplitPlanJson } from "@/lib/ai-prompts";
import { splitIntakeSchema } from "@/lib/validators";
import { epley, jsonError } from "@/lib/utils";
import { rateLimit } from "@/lib/rate-limit";
import { z } from "zod";

const planShape = z.object({
  title: z.string().min(1).max(80),
  overview: z.string().max(2000),
  days: z
    .array(
      z.object({
        name: z.string().min(1).max(60),
        focus: z.string().max(120),
        exercises: z
          .array(
            z.object({
              name: z.string().min(1).max(80),
              muscleGroup: z.string().max(40),
              sets: z.number().int().min(1).max(12),
              reps: z.string().min(1).max(12),
              weightKg: z.number().min(0).max(2000).nullable().optional(),
              rpe: z.number().min(1).max(10).nullable().optional(),
              restSec: z.number().int().min(0).max(900).nullable().optional(),
              note: z.string().max(200).optional(),
            }),
          )
          .min(1),
      }),
    )
    .min(1),
});

function markdownFromPlan(plan: SplitPlanJson): string {
  const lines = [`## ${plan.title}`, "", plan.overview, ""];
  plan.days.forEach((day) => {
    lines.push(`### ${day.name}`, day.focus ? `*${day.focus}*` : "", "");
    day.exercises.forEach((ex) => {
      const weight = ex.weightKg != null ? `@ ${ex.weightKg} kg` : "@ target RPE";
      const rpe = ex.rpe != null ? ` · RPE ${ex.rpe}` : "";
      const rest = ex.restSec != null ? ` · rest ${ex.restSec}s` : "";
      const note = ex.note ? ` — ${ex.note}` : "";
      lines.push(`- ${ex.name}: ${ex.sets} × ${ex.reps} ${weight}${rpe}${rest}${note}`);
    });
    lines.push("");
  });
  return lines.join("\n");
}

/** Suggest a working weight for a target rep range from the user's latest logged lift. */
async function suggestWeight(userId: string, exercise: string, targetReps: string): Promise<number | null> {
  const firstRep = parseInt(targetReps.split("-")[0] ?? "8", 10);
  if (Number.isNaN(firstRep) || firstRep < 1) return null;
  const latest = await prisma.exerciseSet.findFirst({
    where: { workout: { userId }, exercise, weightKg: { not: null } },
    orderBy: { workout: { date: "desc" } },
    select: { weightKg: true, reps: true },
  });
  if (!latest?.weightKg) return null;
  const e1rm = epley(latest.weightKg, latest.reps || firstRep);
  const suggested = e1rm / (1 + firstRep / 30);
  return Math.max(2.5, Math.round(suggested / 2.5) * 2.5);
}

/** Deterministic split built from the exercise catalogue when Gemini is unavailable. */
async function buildFallback(userId: string, intake: SplitIntake): Promise<SplitPlanJson> {
  const days: SplitPlanJson["days"] = [];

  const style = intake.splitStyle?.toLowerCase() ?? "";
  const useUpperLower = style.includes("upper") || style.includes("lower") || intake.daysPerWeek === 4;
  const usePpl = style.includes("ppl") || (style.includes("push") && style.includes("pull")) || intake.daysPerWeek >= 5;
  const useFullBody = style.includes("full") || intake.daysPerWeek <= 3;

  const equipment = intake.equipment.map((e) => e.toLowerCase());
  const has = (name: string) =>
    equipment.some((e) => name.toLowerCase().includes(e) || e.includes(name.toLowerCase())) ||
    equipment.length === 0; // empty = everything available

  const catalogue = await prisma.exercise.findMany({ orderBy: { isPrimary: "desc" } });

  // day template: [name, focus, [muscle groups]]
  let template: [string, string, string[]][] = [];
  if (usePpl && intake.daysPerWeek >= 5) {
    template = [
      ["Push", "Chest, Shoulders, Triceps", ["Chest", "Shoulders", "Triceps"]],
      ["Pull", "Back, Biceps", ["Back", "Biceps"]],
      ["Legs", "Quads, Hamstrings, Glutes, Calves", ["Quads", "Hamstrings", "Glutes", "Calves"]],
      ["Upper", "Chest, Back, Shoulders, Arms", ["Chest", "Back", "Shoulders", "Biceps", "Triceps"]],
      ["Lower", "Quads, Hamstrings, Glutes, Calves", ["Quads", "Hamstrings", "Glutes", "Calves"]],
    ];
  } else if (useUpperLower) {
    template = [
      ["Upper A", "Chest, Back, Shoulders", ["Chest", "Back", "Shoulders"]],
      ["Lower A", "Quads, Hamstrings, Glutes, Calves", ["Quads", "Hamstrings", "Glutes", "Calves"]],
      ["Upper B", "Back, Chest, Shoulders, Arms", ["Back", "Chest", "Shoulders", "Biceps", "Triceps"]],
      ["Lower B", "Quads, Hamstrings, Glutes, Calves", ["Quads", "Hamstrings", "Glutes", "Calves"]],
      ["Arms & Core", "Biceps, Triceps, Core", ["Biceps", "Triceps", "Core"]],
    ];
  } else if (useFullBody) {
    template = [
      ["Full Body A", "Squat pattern, Push, Pull, Core", ["Quads", "Chest", "Back", "Shoulders", "Core"]],
      ["Full Body B", "Hinge pattern, Push, Pull, Core", ["Hamstrings", "Glutes", "Chest", "Back", "Core"]],
      ["Full Body C", "Squat pattern, Push, Pull, Arms", ["Quads", "Shoulders", "Back", "Biceps", "Triceps"]],
    ];
  } else {
    template = [
      ["Chest & Triceps", "Chest, Triceps", ["Chest", "Triceps"]],
      ["Back & Biceps", "Back, Biceps", ["Back", "Biceps"]],
      ["Legs", "Quads, Hamstrings, Glutes, Calves", ["Quads", "Hamstrings", "Glutes", "Calves"]],
      ["Shoulders & Core", "Shoulders, Core", ["Shoulders", "Core"]],
    ];
  }

  const slice = template.slice(0, intake.daysPerWeek);
  for (const [name, focus, groups] of slice) {
    const exercises: SplitPlanJson["days"][number]["exercises"] = [];
    for (const group of groups) {
      const picks = catalogue.filter(
        (c) => c.muscleGroup === group && has(c.equipment) && !exercises.some((e) => e.name === c.name),
      );
      if (picks.length === 0) continue;
      const primary = picks.filter((p) => p.isPrimary)[0] ?? picks[0];
      const isIsolation = primary.category === "isolation";
      const reps = isIsolation ? "10-12" : intake.goal === "strength" ? "5" : "8-10";
      const sets = isIsolation ? 3 : intake.goal === "strength" ? 5 : 4;
      const weightKg = await suggestWeight(userId, primary.name, reps);
      exercises.push({
        name: primary.name,
        muscleGroup: group,
        sets,
        reps,
        weightKg,
        rpe: weightKg != null ? 8 : null,
        restSec: isIsolation ? 90 : 150,
      });
    }
    days.push({ name, focus, exercises });
  }

  return {
    title: `${intake.daysPerWeek}-Day ${intake.goal} Split`,
    overview:
      "A balanced plan built from the exercise catalogue and your logged lifts. Replace any exercise with a same-pattern alternative from the AI Coach when equipment differs.",
    days,
  };
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return jsonError("Unauthorized", 401);
  const userId = session.user.id;

  if (!rateLimit(`ai:${userId}`, 10, 60 * 60 * 1000)) {
    return jsonError("You've reached the AI generation limit for this hour. Please try again later.", 429);
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError("Invalid JSON body", 400);
  }
  const parsed = splitIntakeSchema.safeParse(body);
  if (!parsed.success) return jsonError("Invalid input", 400);
  const intake = parsed.data as SplitIntake;

  let plan: SplitPlanJson;
  let source = "catalogue";

  if (geminiConfigured()) {
    try {
      const ctx = await buildAiContext(userId);
      const { system, user } = splitPlanPrompt(ctx, intake);
      const raw = await generateJson<unknown>(user, { system, temperature: 0.5, maxOutputTokens: 8192 });
      const checked = planShape.safeParse(raw);
      if (checked.success) {
        plan = checked.data;
        source = "gemini";
      } else {
        plan = await buildFallback(userId, intake);
      }
    } catch (err) {
      if (err instanceof GeminiError && err.status === 503) {
        plan = await buildFallback(userId, intake);
      } else {
        plan = await buildFallback(userId, intake);
      }
    }
  } else {
    plan = await buildFallback(userId, intake);
  }

  const content = markdownFromPlan(plan);

  // Deactivate other plans, then persist this one as the active split.
  await prisma.aIPlan.updateMany({ where: { userId }, data: { active: false } });
  const saved = await prisma.aIPlan.create({
    data: {
      userId,
      kind: "split",
      title: plan.title,
      content,
      active: true,
      days: {
        create: plan.days.map((day, i) => ({
          dayNumber: i + 1,
          name: day.name,
          focus: day.focus,
          exercises: {
            create: day.exercises.map((ex, j) => ({
              name: ex.name,
              muscleGroup: ex.muscleGroup,
              sets: ex.sets,
              reps: ex.reps,
              weightKg: ex.weightKg ?? null,
              rpe: ex.rpe ?? null,
              restSec: ex.restSec ?? null,
              order: j,
            })),
          },
        })),
      },
    },
    include: { days: { include: { exercises: { orderBy: { order: "asc" } } }, orderBy: { dayNumber: "asc" } } },
  });

  return Response.json({ id: saved.id, title: saved.title, source, plan }, { status: 201 });
}
