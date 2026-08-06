// ------------------------------------------------------------------
// Shared training-split generator: Gemini first, deterministic
// catalogue fallback second, then atomic persistence as the active plan.
// Used by both /api/ai/split and the agent's regenerate_split tool.
// ------------------------------------------------------------------

import { prisma } from "@/lib/prisma";
import { generateJson, geminiConfigured } from "@/lib/gemini";
import { buildAiContext } from "@/lib/ai-context";
import { splitPlanPrompt, type SplitIntake, type SplitPlanJson } from "@/lib/ai-prompts";
import { epley } from "@/lib/utils";
import { z } from "zod";

// Gemini JSON mode occasionally stringifies numbers; coerce them back while
// preserving null (z.coerce.number() would turn null into 0).
const num = (schema: z.ZodNumber) =>
  z.preprocess((v) => (typeof v === "string" && v.trim() !== "" ? Number(v) : v), schema);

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
              muscleGroup: z.string().min(1).max(40),
              sets: z.coerce.number().int().min(1).max(12),
              reps: z.string().min(1).max(12),
              weightKg: num(z.number().min(0).max(2000)).nullable().optional(),
              rpe: num(z.number().min(1).max(10)).nullable().optional(),
              restSec: num(z.number().int().min(0).max(900)).nullable().optional(),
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
function suggestWeight(
  latestByExercise: Map<string, { weightKg: number; reps: number }>,
  exercise: string,
  targetReps: string,
): number | null {
  const firstRep = parseInt(targetReps.split("-")[0] ?? "8", 10);
  if (Number.isNaN(firstRep) || firstRep < 1) return null;
  const latest = latestByExercise.get(exercise);
  if (!latest) return null;
  const e1rm = epley(latest.weightKg, latest.reps || firstRep);
  const suggested = e1rm / (1 + firstRep / 30);
  return Math.max(2.5, Math.round(suggested / 2.5) * 2.5);
}

/** One query for the user's most recent working weight per exercise (avoids N+1). */
async function latestLiftsByExercise(userId: string): Promise<Map<string, { weightKg: number; reps: number }>> {
  const sets = await prisma.exerciseSet.findMany({
    where: { workout: { userId }, weightKg: { not: null } },
    orderBy: { workout: { date: "desc" } },
    select: { exercise: true, weightKg: true, reps: true },
    take: 400,
  });
  const map = new Map<string, { weightKg: number; reps: number }>();
  for (const s of sets) {
    if (!map.has(s.exercise) && s.weightKg != null) {
      map.set(s.exercise, { weightKg: s.weightKg, reps: s.reps });
    }
  }
  return map;
}

/** Deterministic split built from the exercise catalogue when Gemini is unavailable. */
async function buildFallback(userId: string, intake: SplitIntake): Promise<SplitPlanJson> {
  const days: SplitPlanJson["days"] = [];
  const latestByExercise = await latestLiftsByExercise(userId);

  const style = intake.splitStyle?.toLowerCase() ?? "";
  const useUpperLower = style.includes("upper") || style.includes("lower") || intake.daysPerWeek === 4;
  const usePpl = style.includes("ppl") || (style.includes("push") && style.includes("pull")) || intake.daysPerWeek >= 5;
  const useFullBody = style.includes("full") || intake.daysPerWeek <= 3;

  const equipment = intake.equipment.map((e) => e.toLowerCase());
  const has = (name: string) =>
    equipment.some((e) => name.toLowerCase().includes(e) || e.includes(name.toLowerCase())) ||
    equipment.length === 0; // empty = everything available

  // Respect athletes who must avoid spinal loading (back pain, disc issues, or
  // simply hating deadlifts): never prescribe the barbell spinal lifts, and
  // prefer machine/seated leg work.
  const avoidSpine = /(spine|spinal|back pain|lower back|disc|hernia|deadlift)/i.test(intake.notes ?? "");
  const spineLoaders = new Set([
    "Deadlift",
    "Conventional Deadlift",
    "Sumo Deadlift",
    "Romanian Deadlift",
    "Rack Pull",
    "Good Morning",
    "Back Squat",
    "Front Squat",
  ]);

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
        (c) =>
          c.muscleGroup === group &&
          has(c.equipment) &&
          !(avoidSpine && spineLoaders.has(c.name)) &&
          !exercises.some((e) => e.name === c.name),
      );
      if (picks.length === 0) continue;
      const primary = picks.filter((p) => p.isPrimary)[0] ?? picks[0];
      const isIsolation = primary.category === "isolation";
      const reps = isIsolation ? "10-12" : intake.goal === "strength" ? "5" : "8-10";
      const sets = isIsolation ? 3 : intake.goal === "strength" ? 5 : 4;
      const weightKg = suggestWeight(latestByExercise, primary.name, reps);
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

export interface GeneratedSplit {
  plan: SplitPlanJson;
  source: "gemini" | "catalogue";
  saved: Awaited<ReturnType<typeof persistSplit>>;
}

async function persistSplit(userId: string, plan: SplitPlanJson) {
  const content = markdownFromPlan(plan);
  // Atomically deactivate other plans and persist this one as the active split.
  return prisma.$transaction(async (tx) => {
    await tx.aIPlan.updateMany({ where: { userId }, data: { active: false } });
    return tx.aIPlan.create({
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
  });
}

/**
 * Generate a split (Gemini with catalogue fallback) and persist it as the
 * user's active plan. Never throws on AI failure — degrades to the catalogue.
 */
export async function generateAndPersistSplit(userId: string, intake: SplitIntake): Promise<GeneratedSplit> {
  let plan: SplitPlanJson;
  let source: GeneratedSplit["source"] = "catalogue";

  if (geminiConfigured()) {
    try {
      const ctx = await buildAiContext(userId);
      const { system, user } = splitPlanPrompt(ctx, intake);
      const raw = await generateJson<unknown>(user, { system, temperature: 0.5, maxOutputTokens: 8192 });
      const checked = planShape.safeParse(raw);
      if (checked.success) {
        // Clamp to the requested day count — the model occasionally over-delivers.
        plan = { ...checked.data, days: checked.data.days.slice(0, intake.daysPerWeek) };
        source = "gemini";
      } else {
        plan = await buildFallback(userId, intake);
      }
    } catch {
      plan = await buildFallback(userId, intake);
    }
  } else {
    plan = await buildFallback(userId, intake);
  }

  const saved = await persistSplit(userId, plan);
  return { plan, source, saved };
}
