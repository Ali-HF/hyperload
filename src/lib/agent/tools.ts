// ------------------------------------------------------------------
// Agent tools: the actions the embedded coach can take on the user's
// behalf. Each tool has a Gemini function declaration, a zod input
// schema for validation, and an executor that runs with the user's id
// (every query is ownership-scoped). Executors return a short summary
// for the model plus human-readable action chips for the UI.
// ------------------------------------------------------------------

import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { generateAndPersistSplit } from "@/lib/split-generator";
import type { SplitIntake } from "@/lib/ai-prompts";

export interface AgentAction {
  label: string;
  detail: string;
}

export interface ToolResult {
  summary: string; // what the model sees (including "Error: ...")
  actions: AgentAction[]; // what the user sees as chips
}

type PropType = "STRING" | "NUMBER" | "INTEGER" | "BOOLEAN" | "ARRAY" | "OBJECT";

interface PropSchema {
  type: PropType;
  description?: string;
  enum?: string[];
  items?: PropSchema;
  properties?: Record<string, PropSchema>;
  required?: string[];
  nullable?: boolean;
}

export interface AgentTool<S extends z.ZodType = z.ZodType> {
  name: string;
  description: string;
  needsConfirm?: boolean;
  properties: Record<string, PropSchema>;
  required: string[];
  schema: S;
  run: (userId: string, args: z.infer<S>) => Promise<ToolResult>;
}

// --- input schemas ---------------------------------------------------

const updateProfileSchema = z.object({
  goals: z.string().max(2000).optional(),
  preferredSplit: z.string().max(40).optional(),
  gymEquipment: z.string().max(300).optional(),
  dailyCalorieTarget: z.number().int().min(800).max(10000).optional(),
  dailyProteinTarget: z.number().int().min(0).max(1000).optional(),
  age: z.number().int().min(13).max(100).optional(),
  sex: z.enum(["male", "female", "other"]).optional(),
  heightCm: z.number().min(50).max(260).optional(),
  trainingYears: z.number().min(0).max(60).optional(),
});

const regenerateSplitSchema = z.object({
  daysPerWeek: z.number().int().min(2).max(6),
  goal: z.enum(["strength", "hypertrophy", "fat loss", "general fitness"]).optional(),
  experience: z.enum(["beginner", "intermediate", "advanced"]).optional(),
  equipment: z.array(z.string().min(1).max(40)).max(12).optional(),
  splitStyle: z.string().max(40).optional(),
  notes: z.string().max(600).optional(),
});

const updatePlanExerciseSchema = z.object({
  exercise: z.string().min(1).max(80),
  sets: z.number().int().min(1).max(12).optional(),
  reps: z.string().min(1).max(12).optional(),
  weightKg: z.number().min(0).max(2000).nullable().optional(),
  rpe: z.number().min(1).max(10).nullable().optional(),
  restSec: z.number().int().min(0).max(900).nullable().optional(),
});

const addPlanExerciseSchema = z.object({
  day: z.number().int().min(1).max(7),
  name: z.string().min(1).max(80),
  muscleGroup: z.string().max(40).optional(),
  sets: z.number().int().min(1).max(12).optional(),
  reps: z.string().min(1).max(12).optional(),
  weightKg: z.number().min(0).max(2000).nullable().optional(),
  rpe: z.number().min(1).max(10).nullable().optional(),
  restSec: z.number().int().min(0).max(900).nullable().optional(),
});

const removePlanExerciseSchema = z.object({ exercise: z.string().min(1).max(80) });

const exerciseNameSchema = z.object({ exercise: z.string().min(1).max(80) });

const markDoneSchema = z.object({
  exercise: z.string().min(1).max(80),
  feeling: z.enum(["easy", "good", "tough", "failed"]).optional(),
});

const feelingSchema = z.object({
  exercise: z.string().min(1).max(80),
  feeling: z.enum(["easy", "good", "tough", "failed"]),
});

const logWorkoutSchema = z.object({
  date: z.string().optional(),
  name: z.string().max(80).optional(),
  notes: z.string().max(1000).optional(),
  sets: z
    .array(
      z.object({
        exercise: z.string().min(1).max(80),
        muscleGroup: z.string().max(40).optional(),
        reps: z.number().int().min(0).max(200),
        weightKg: z.number().min(0).max(2000).nullable().optional(),
        rpe: z.number().min(0).max(10).nullable().optional(),
        rir: z.number().int().min(0).max(20).nullable().optional(),
      }),
    )
    .min(1)
    .max(60),
});

const logNutritionSchema = z.object({
  date: z.string().optional(),
  calories: z.number().int().min(0).max(20000),
  protein: z.number().int().min(0).max(2000),
  carbs: z.number().int().min(0).max(5000).optional(),
  fat: z.number().int().min(0).max(3000).optional(),
  fiber: z.number().int().min(0).max(1000).optional(),
});

const logBodyWeightSchema = z.object({
  date: z.string().optional(),
  weightKg: z.number().min(20).max(500),
});

const logMeasurementsSchema = z.object({
  date: z.string().optional(),
  waistCm: z.number().min(20).max(400).optional(),
  chestCm: z.number().min(20).max(400).optional(),
  armCm: z.number().min(10).max(200).optional(),
  thighCm: z.number().min(10).max(300).optional(),
  bodyFatPct: z.number().min(1).max(70).optional(),
  method: z.string().max(40).optional(),
});

const logRecoverySchema = z.object({
  date: z.string().optional(),
  dietAdherence: z.number().int().min(1).max(10).optional(),
  hunger: z.number().int().min(1).max(10).optional(),
  energy: z.number().int().min(1).max(10).optional(),
  digestion: z.number().int().min(1).max(10).optional(),
  soreness: z.number().int().min(1).max(10).optional(),
  jointNiggles: z.number().int().min(1).max(10).optional(),
  fatigue: z.number().int().min(1).max(10).optional(),
  notes: z.string().max(1000).optional(),
});

const logSleepSchema = z.object({
  date: z.string().optional(),
  hours: z.number().min(0).max(24),
  quality: z.number().int().min(1).max(10).optional(),
});

const logLifestyleSchema = z.object({
  date: z.string().optional(),
  stress: z.number().int().min(1).max(10).optional(),
  steps: z.number().int().min(0).max(300000).optional(),
  hydrationL: z.number().min(0).max(20).optional(),
  menstrual: z.enum(["none", "period", "follicular", "ovulation", "luteal"]).optional(),
  notes: z.string().max(1000).optional(),
});

// --- helpers ---------------------------------------------------------

/** Pick a sensible goal from the athlete's free-text goals when none is given. */
function inferGoal(goals: string | null | undefined): SplitIntake["goal"] {
  const g = (goals ?? "").toLowerCase();
  if (/strength|power|max/.test(g)) return "strength";
  if (/fat loss|fat-loss|cut|lean|shred|weight loss/.test(g)) return "fat loss";
  return "hypertrophy";
}

/**
 * Parse a date from an agent argument. YYYY-MM-DD is parsed at local noon
 * (timezone-safe, matching the app's form convention); other formats fall
 * back to the Date parser.
 */
function parseDate(value: unknown): Date {
  if (typeof value === "string" && value.trim()) {
    const v = value.trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(v)) {
      const [y, m, d] = v.split("-").map(Number);
      return new Date(y, (m ?? 1) - 1, d ?? 1, 12, 0, 0);
    }
    const parsed = new Date(v);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  return new Date();
}

function errorResult(message: string): ToolResult {
  return { summary: `Error: ${message}`, actions: [] };
}

async function getActivePlan(userId: string) {
  return prisma.aIPlan.findFirst({
    where: { userId, active: true, kind: "split" },
    include: { days: { include: { exercises: { orderBy: { order: "asc" } } }, orderBy: { dayNumber: "asc" } } },
  });
}

type ActivePlan = Awaited<ReturnType<typeof getActivePlan>>;

/** Case-insensitive exercise lookup across the active plan's days. */
function findExercise(plan: ActivePlan, name: string) {
  if (!plan) return null;
  const needle = name.trim().toLowerCase();
  for (const day of plan.days) {
    const exercise = day.exercises.find((e) => e.name.toLowerCase() === needle);
    if (exercise) return { day, exercise };
  }
  return null;
}

// --- tools -----------------------------------------------------------

/** Preserves the concrete schema type of each tool so run() args stay typed. */
function defineTool<S extends z.ZodType>(tool: AgentTool<S>): AgentTool<S> {
  return tool;
}

export const AGENT_TOOLS = [
  defineTool({
    name: "update_profile",
    description:
      "Update the athlete's profile or nutrition targets: goals, preferred split style, equipment available, daily calorie target, daily protein target, age, sex, height, training years.",
    properties: {
      goals: { type: "STRING", description: "Free-text training goals / priorities" },
      preferredSplit: { type: "STRING", description: "e.g. UpperLower, PPL, FullBody, Bro" },
      gymEquipment: { type: "STRING", description: "Comma-separated equipment: barbell,dumbbells,cables,machine" },
      dailyCalorieTarget: { type: "INTEGER", description: "Daily calorie target (kcal)" },
      dailyProteinTarget: { type: "INTEGER", description: "Daily protein target (grams)" },
      age: { type: "INTEGER", description: "Age in years" },
      sex: { type: "STRING", enum: ["male", "female", "other"] },
      heightCm: { type: "NUMBER", description: "Height in cm" },
      trainingYears: { type: "NUMBER", description: "Years of training experience" },
    },
    required: [],
    schema: updateProfileSchema,
    async run(userId, args: z.infer<typeof updateProfileSchema>) {
      const data = Object.fromEntries(
        Object.entries(args as Record<string, unknown>).filter(([, v]) => v !== undefined && v !== null),
      );
      if (Object.keys(data).length === 0) return errorResult("No profile fields provided.");
      await prisma.user.update({ where: { id: userId }, data });
      return {
        summary: `Profile updated: ${Object.keys(data).join(", ")}.`,
        actions: [{ label: "Updated profile", detail: Object.keys(data).map((k) => k).join(", ") }],
      };
    },
  }),
  defineTool({
    name: "regenerate_split",
    description:
      "Rebuild the athlete's entire active training split (this replaces the current active plan). Provide days per week and any notes like exercises to avoid (e.g. no deadlifts). Goal, experience, equipment and split style default from the athlete's profile when not supplied.",
    needsConfirm: true,
    properties: {
      daysPerWeek: { type: "INTEGER", description: "Training days per week (2-6)" },
      goal: { type: "STRING", enum: ["strength", "hypertrophy", "fat loss", "general fitness"], description: "Defaults to their profile goal" },
      experience: { type: "STRING", enum: ["beginner", "intermediate", "advanced"] },
      equipment: { type: "ARRAY", items: { type: "STRING" }, description: "Equipment available, e.g. [barbell, cables]" },
      splitStyle: { type: "STRING", description: "e.g. UpperLower, PPL, FullBody" },
      notes: { type: "STRING", description: "Limitations, exercises to avoid, priorities" },
    },
    required: ["daysPerWeek"],
    schema: regenerateSplitSchema,
    async run(userId, args: z.infer<typeof regenerateSplitSchema>) {
      const user = await prisma.user.findUnique({ where: { id: userId } });
      const intake: SplitIntake = {
        daysPerWeek: args.daysPerWeek,
        goal: args.goal ?? inferGoal(user?.goals),
        experience:
          args.experience ?? (user?.trainingYears != null && user.trainingYears >= 2 ? "intermediate" : "beginner"),
        equipment: args.equipment ?? (user?.gymEquipment ? user.gymEquipment.split(",").map((s) => s.trim()).filter(Boolean) : []),
        splitStyle: args.splitStyle ?? user?.preferredSplit ?? undefined,
        notes: [args.notes, user?.goals ?? ""].filter(Boolean).join(" · "),
      };
      const { source, saved } = await generateAndPersistSplit(userId, intake);
      return {
        summary: `New active split created: "${saved.title}" (generated from ${source}).`,
        actions: [{ label: "New split", detail: `${saved.title} · ${saved.days.length} days` }],
      };
    },
  }),
  defineTool({
    name: "update_plan_exercise",
    description:
      "Change the sets, reps, weight, RPE or rest time of an exercise in the athlete's current active split. Match the exercise by its exact name.",
    properties: {
      exercise: { type: "STRING", description: "Name of the exercise in the plan, e.g. Bench Press" },
      sets: { type: "INTEGER", description: "Number of sets (1-12)" },
      reps: { type: "STRING", description: "Reps, e.g. \"8-10\" or \"5\"" },
      weightKg: { type: "NUMBER", nullable: true, description: "Working weight in kg" },
      rpe: { type: "NUMBER", nullable: true, description: "RPE 1-10" },
      restSec: { type: "INTEGER", nullable: true, description: "Rest between sets in seconds" },
    },
    required: ["exercise"],
    schema: updatePlanExerciseSchema,
    async run(userId, args: z.infer<typeof updatePlanExerciseSchema>) {
      const plan = await getActivePlan(userId);
      const hit = findExercise(plan, args.exercise);
      if (!hit) {
        return errorResult(`Could not find "${args.exercise}" in the active split. Check the name and try again.`);
      }
      const data: Record<string, unknown> = {};
      if (args.sets !== undefined) data.sets = args.sets;
      if (args.reps !== undefined) data.reps = args.reps;
      if (args.weightKg !== undefined) data.weightKg = args.weightKg;
      if (args.rpe !== undefined) data.rpe = args.rpe;
      if (args.restSec !== undefined) data.restSec = args.restSec;
      if (Object.keys(data).length === 0) return errorResult("Nothing to change — provide at least one field.");
      await prisma.planExercise.update({ where: { id: hit.exercise.id }, data });
      const w = data.weightKg != null ? ` @${data.weightKg}kg` : "";
      const r = data.rpe != null ? ` RPE${data.rpe}` : "";
      return {
        summary: `Updated ${hit.exercise.name} in ${hit.day.name}.`,
        actions: [
          {
            label: "Updated exercise",
            detail: `${hit.exercise.name} → ${data.sets ?? hit.exercise.sets}×${data.reps ?? hit.exercise.reps}${w}${r}`,
          },
        ],
      };
    },
  }),
  defineTool({
    name: "add_plan_exercise",
    description:
      "Add a new exercise to a day of the athlete's current active split (dayNumber 1 = first day).",
    properties: {
      day: { type: "INTEGER", description: "Day number (1 = first day of the split)" },
      name: { type: "STRING", description: "Exercise name" },
      muscleGroup: { type: "STRING", description: "e.g. Chest, Back, Biceps" },
      sets: { type: "INTEGER", description: "Sets (1-12)" },
      reps: { type: "STRING", description: "e.g. \"10-12\"" },
      weightKg: { type: "NUMBER", nullable: true, description: "Working weight in kg" },
      rpe: { type: "NUMBER", nullable: true, description: "RPE 1-10" },
      restSec: { type: "INTEGER", nullable: true, description: "Rest in seconds" },
    },
    required: ["day", "name"],
    schema: addPlanExerciseSchema,
    async run(userId, args: z.infer<typeof addPlanExerciseSchema>) {
      const plan = await getActivePlan(userId);
      if (!plan) return errorResult("No active split plan yet — ask the coach to build one first.");
      const day = plan.days.find((d) => d.dayNumber === args.day);
      if (!day) return errorResult(`The active split has no day ${args.day}.`);
      const order = day.exercises.reduce((m, e) => Math.max(m, e.order), -1) + 1;
      await prisma.planExercise.create({
        data: {
          planDayId: day.id,
          name: args.name,
          muscleGroup: args.muscleGroup ?? null,
          sets: args.sets ?? 3,
          reps: args.reps ?? "10-12",
          weightKg: args.weightKg ?? null,
          rpe: args.rpe ?? null,
          restSec: args.restSec ?? null,
          order,
        },
      });
      return {
        summary: `Added ${args.name} to ${day.name}.`,
        actions: [{ label: "Added exercise", detail: `${args.name} → ${args.sets ?? 3}×${args.reps ?? "10-12"} (Day ${args.day})` }],
      };
    },
  }),
  defineTool({
    name: "remove_plan_exercise",
    description:
      "Remove an exercise from the athlete's current active split. This cannot be undone — confirm with the athlete first.",
    needsConfirm: true,
    properties: {
      exercise: { type: "STRING", description: "Name of the exercise to remove" },
    },
    required: ["exercise"],
    schema: removePlanExerciseSchema,
    async run(userId, args: z.infer<typeof removePlanExerciseSchema>) {
      const plan = await getActivePlan(userId);
      const hit = findExercise(plan, args.exercise);
      if (!hit) return errorResult(`Could not find "${args.exercise}" in the active split.`);
      await prisma.planExercise.delete({ where: { id: hit.exercise.id } });
      return {
        summary: `Removed ${args.exercise} from ${hit.day.name}.`,
        actions: [{ label: "Removed exercise", detail: `${args.exercise} (${hit.day.name})` }],
      };
    },
  }),
  defineTool({
    name: "mark_exercise_done",
    description: "Mark an exercise in the active split as completed for today (status becomes done).",
    properties: {
      exercise: { type: "STRING", description: "Exercise name" },
      feeling: { type: "STRING", enum: ["easy", "good", "tough", "failed"], description: "How it felt" },
    },
    required: ["exercise"],
    schema: markDoneSchema,
    async run(userId, args: z.infer<typeof markDoneSchema>) {
      const plan = await getActivePlan(userId);
      const hit = findExercise(plan, args.exercise);
      if (!hit) return errorResult(`Could not find "${args.exercise}" in the active split.`);
      await prisma.planExercise.update({
        where: { id: hit.exercise.id },
        data: { status: "done", feeling: args.feeling ?? null, completedAt: new Date() },
      });
      return {
        summary: `Marked ${args.exercise} as done.`,
        actions: [{ label: "Marked done", detail: `${args.exercise}${args.feeling ? ` · ${args.feeling}` : ""}` }],
      };
    },
  }),
  defineTool({
    name: "mark_exercise_pending",
    description: "Reset an exercise in the active split back to not-done.",
    properties: { exercise: { type: "STRING", description: "Exercise name" } },
    required: ["exercise"],
    schema: exerciseNameSchema,
    async run(userId, args: z.infer<typeof exerciseNameSchema>) {
      const plan = await getActivePlan(userId);
      const hit = findExercise(plan, args.exercise);
      if (!hit) return errorResult(`Could not find "${args.exercise}" in the active split.`);
      await prisma.planExercise.update({
        where: { id: hit.exercise.id },
        data: { status: "pending", feeling: null, completedAt: null },
      });
      return {
        summary: `Reset ${args.exercise} to pending.`,
        actions: [{ label: "Reset", detail: args.exercise }],
      };
    },
  }),
  defineTool({
    name: "set_exercise_feeling",
    description: "Record how an exercise in the active split felt (easy, good, tough, failed).",
    properties: {
      exercise: { type: "STRING", description: "Exercise name" },
      feeling: { type: "STRING", enum: ["easy", "good", "tough", "failed"] },
    },
    required: ["exercise", "feeling"],
    schema: feelingSchema,
    async run(userId, args: z.infer<typeof feelingSchema>) {
      const plan = await getActivePlan(userId);
      const hit = findExercise(plan, args.exercise);
      if (!hit) return errorResult(`Could not find "${args.exercise}" in the active split.`);
      await prisma.planExercise.update({ where: { id: hit.exercise.id }, data: { feeling: args.feeling } });
      return {
        summary: `Recorded ${args.feeling} for ${args.exercise}.`,
        actions: [{ label: "Feeling recorded", detail: `${args.exercise} · ${args.feeling}` }],
      };
    },
  }),
  defineTool({
    name: "log_workout",
    description:
      "Log a completed workout to the Training history: one or more exercises, each with sets, reps, weight (kg), and optional RPE. setNumber is assigned automatically.",
    properties: {
      date: { type: "STRING", description: "Date as YYYY-MM-DD (defaults to today)" },
      name: { type: "STRING", description: "Optional workout name, e.g. Upper A" },
      notes: { type: "STRING", description: "Optional notes" },
      sets: {
        type: "ARRAY",
        description: "Exercise entries",
        items: {
          type: "OBJECT",
          properties: {
            exercise: { type: "STRING" },
            muscleGroup: { type: "STRING", description: "e.g. Chest" },
            reps: { type: "INTEGER" },
            weightKg: { type: "NUMBER", nullable: true },
            rpe: { type: "NUMBER", nullable: true },
            rir: { type: "INTEGER", nullable: true },
          },
          required: ["exercise", "reps"],
        },
      },
    },
    required: ["sets"],
    schema: logWorkoutSchema,
    async run(userId, args: z.infer<typeof logWorkoutSchema>) {
      await prisma.workout.create({
        data: {
          userId,
          date: parseDate(args.date),
          name: args.name ?? null,
          notes: args.notes ?? null,
          sets: {
            create: args.sets.map((s, i) => ({
              exercise: s.exercise,
              muscleGroup: s.muscleGroup ?? "Other",
              setNumber: i + 1,
              reps: s.reps,
              weightKg: s.weightKg ?? null,
              rpe: s.rpe ?? null,
              rir: s.rir ?? null,
            })),
          },
        },
      });
      const exercises = Array.from(new Set(args.sets.map((s) => s.exercise)));
      return {
        summary: `Logged workout with ${args.sets.length} sets across ${exercises.length} exercises.`,
        actions: [{ label: "Workout logged", detail: `${args.name ?? "Workout"} · ${exercises.join(", ")}` }],
      };
    },
  }),
  defineTool({
    name: "log_nutrition",
    description: "Log a day's nutrition: calories and macros (protein, carbs, fat, fiber in grams).",
    properties: {
      date: { type: "STRING", description: "Date as YYYY-MM-DD (defaults to today)" },
      calories: { type: "INTEGER" },
      protein: { type: "INTEGER", description: "grams" },
      carbs: { type: "INTEGER", description: "grams" },
      fat: { type: "INTEGER", description: "grams" },
      fiber: { type: "INTEGER", description: "grams" },
    },
    required: ["calories", "protein"],
    schema: logNutritionSchema,
    async run(userId, args: z.infer<typeof logNutritionSchema>) {
      await prisma.nutritionLog.create({
        data: {
          userId,
          date: parseDate(args.date),
          calories: args.calories,
          protein: args.protein,
          carbs: args.carbs ?? null,
          fat: args.fat ?? null,
          fiber: args.fiber ?? null,
        },
      });
      return {
        summary: `Logged nutrition: ${args.calories} kcal, ${args.protein}g protein.`,
        actions: [{ label: "Nutrition logged", detail: `${args.calories} kcal · ${args.protein}g protein` }],
      };
    },
  }),
  defineTool({
    name: "log_body_weight",
    description: "Log a body-weight entry (kg).",
    properties: {
      date: { type: "STRING", description: "Date as YYYY-MM-DD (defaults to today)" },
      weightKg: { type: "NUMBER" },
    },
    required: ["weightKg"],
    schema: logBodyWeightSchema,
    async run(userId, args: z.infer<typeof logBodyWeightSchema>) {
      await prisma.bodyWeightLog.create({ data: { userId, date: parseDate(args.date), weightKg: args.weightKg } });
      return {
        summary: `Logged body weight: ${args.weightKg} kg.`,
        actions: [{ label: "Weight logged", detail: `${args.weightKg} kg` }],
      };
    },
  }),
  defineTool({
    name: "log_measurements",
    description: "Log body measurements: waist, chest, arm, thigh in cm, and body fat % (optional).",
    properties: {
      date: { type: "STRING", description: "Date as YYYY-MM-DD (defaults to today)" },
      waistCm: { type: "NUMBER", nullable: true },
      chestCm: { type: "NUMBER", nullable: true },
      armCm: { type: "NUMBER", nullable: true },
      thighCm: { type: "NUMBER", nullable: true },
      bodyFatPct: { type: "NUMBER", nullable: true },
      method: { type: "STRING", description: "dexa, calipers, bioimpedance or estimate" },
    },
    required: [],
    schema: logMeasurementsSchema,
    async run(userId, args: z.infer<typeof logMeasurementsSchema>) {
      await prisma.measurementLog.create({
        data: {
          userId,
          date: parseDate(args.date),
          waistCm: args.waistCm ?? null,
          chestCm: args.chestCm ?? null,
          armCm: args.armCm ?? null,
          thighCm: args.thighCm ?? null,
          bodyFatPct: args.bodyFatPct ?? null,
          method: args.method ?? null,
        },
      });
      const parts = ["waist", "chest", "arm", "thigh"].filter((k) => (args as Record<string, unknown>)[`${k}Cm`] !== undefined);
      if (args.bodyFatPct !== undefined) parts.push("body fat");
      return {
        summary: `Logged measurements: ${parts.join(", ") || "entry"}.`,
        actions: [{ label: "Measurements logged", detail: parts.join(", ") || "entry saved" }],
      };
    },
  }),
  defineTool({
    name: "log_recovery",
    description:
      "Log a daily recovery check-in: diet adherence, hunger, energy, digestion, soreness, joint niggles, fatigue (all 1-10) and optional notes.",
    properties: {
      date: { type: "STRING", description: "Date as YYYY-MM-DD (defaults to today)" },
      dietAdherence: { type: "INTEGER", description: "1-10" },
      hunger: { type: "INTEGER", description: "1-10" },
      energy: { type: "INTEGER", description: "1-10" },
      digestion: { type: "INTEGER", description: "1-10" },
      soreness: { type: "INTEGER", description: "1-10, higher = more sore" },
      jointNiggles: { type: "INTEGER", description: "1-10" },
      fatigue: { type: "INTEGER", description: "1-10" },
      notes: { type: "STRING" },
    },
    required: [],
    schema: logRecoverySchema,
    async run(userId, args: z.infer<typeof logRecoverySchema>) {
      await prisma.recoveryLog.create({
        data: {
          userId,
          date: parseDate(args.date),
          dietAdherence: args.dietAdherence ?? null,
          hunger: args.hunger ?? null,
          energy: args.energy ?? null,
          digestion: args.digestion ?? null,
          soreness: args.soreness ?? null,
          jointNiggles: args.jointNiggles ?? null,
          fatigue: args.fatigue ?? null,
          notes: args.notes ?? null,
        },
      });
      return {
        summary: "Logged recovery check-in.",
        actions: [{ label: "Recovery logged", detail: `energy ${args.energy ?? "?"}/10 · soreness ${args.soreness ?? "?"}/10` }],
      };
    },
  }),
  defineTool({
    name: "log_sleep",
    description: "Log last night's sleep: hours and optional quality (1-10).",
    properties: {
      date: { type: "STRING", description: "Date as YYYY-MM-DD (defaults to today)" },
      hours: { type: "NUMBER", description: "Hours slept" },
      quality: { type: "INTEGER", description: "1-10" },
    },
    required: ["hours"],
    schema: logSleepSchema,
    async run(userId, args: z.infer<typeof logSleepSchema>) {
      await prisma.sleepLog.create({
        data: { userId, date: parseDate(args.date), hours: args.hours, quality: args.quality ?? null },
      });
      return {
        summary: `Logged sleep: ${args.hours} hours.`,
        actions: [{ label: "Sleep logged", detail: `${args.hours}h${args.quality ? ` · quality ${args.quality}/10` : ""}` }],
      };
    },
  }),
  defineTool({
    name: "log_lifestyle",
    description:
      "Log a daily lifestyle entry: stress (1-10), steps, hydration in litres, optional menstrual phase, and notes.",
    properties: {
      date: { type: "STRING", description: "Date as YYYY-MM-DD (defaults to today)" },
      stress: { type: "INTEGER", description: "1-10" },
      steps: { type: "INTEGER" },
      hydrationL: { type: "NUMBER", description: "litres" },
      menstrual: { type: "STRING", enum: ["none", "period", "follicular", "ovulation", "luteal"] },
      notes: { type: "STRING" },
    },
    required: [],
    schema: logLifestyleSchema,
    async run(userId, args: z.infer<typeof logLifestyleSchema>) {
      await prisma.lifestyleLog.create({
        data: {
          userId,
          date: parseDate(args.date),
          stress: args.stress ?? null,
          steps: args.steps ?? null,
          hydrationL: args.hydrationL ?? null,
          menstrual: args.menstrual ?? null,
          notes: args.notes ?? null,
        },
      });
      return {
        summary: "Logged lifestyle entry.",
        actions: [{ label: "Lifestyle logged", detail: args.stress != null ? `stress ${args.stress}/10` : "entry saved" }],
      };
    },
  }),
];

const TOOL_INDEX = new Map(AGENT_TOOLS.map((t) => [t.name, t]));

/**
 * Validate arguments against the tool's schema and run it.
 * Never throws — every failure becomes an Error summary the model can see.
 */
export async function executeAgentTool(userId: string, name: string, args: unknown): Promise<ToolResult> {
  const tool = TOOL_INDEX.get(name);
  if (!tool) return errorResult(`Unknown tool "${name}".`);
  const parsed = tool.schema.safeParse(args ?? {});
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ");
    return errorResult(`Invalid arguments for ${name}: ${issues}`);
  }
  try {
    // parsed.data is validated against this exact tool's schema.
    return await tool.run(userId, parsed.data as never);
  } catch (err) {
    return errorResult(`${name} failed: ${err instanceof Error ? err.message : "unknown error"}`);
  }
}

export function getAgentTool(name: string): AgentTool | undefined {
  return TOOL_INDEX.get(name);
}

/** Gemini function declarations for the whole tool set. */
export function toolDeclarations() {
  return AGENT_TOOLS.map((t) => ({
    name: t.name,
    description: t.description,
    parameters: {
      type: "OBJECT",
      properties: t.properties,
      ...(t.required.length ? { required: t.required } : {}),
    },
  }));
}
