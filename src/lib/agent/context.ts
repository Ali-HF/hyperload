// ------------------------------------------------------------------
// Agent context: a markdown pack of the user's live data, tailored to
// the page they are currently looking at, so the embedded coach reasons
// about real state and knows where its changes will show up.
// ------------------------------------------------------------------

import { prisma } from "@/lib/prisma";

const day = (d: Date) => d.toISOString().slice(0, 10);

export interface PageInfo {
  label: string;
  hint: string;
}

export const PAGE_INFO: Record<string, PageInfo> = {
  dashboard: {
    label: "Dashboard (overview of training, nutrition and body stats)",
    hint: "Summarize status, or adjust targets and log data on their behalf.",
  },
  today: {
    label: "Today (the active split day with a rest timer — exercises are checked off one by one)",
    hint: "The ACTIVE SPLIT below is exactly what this page shows. Marking exercises done, adjusting weights/reps, or swapping exercises here updates this page instantly.",
  },
  training: {
    label: "Training (workout history, volume charts, plateau detection)",
    hint: "Help them log workouts, analyse volume/plateaus, or change the active plan.",
  },
  nutrition: {
    label: "Nutrition (daily calories & macro logging against targets)",
    hint: "Help them log intake, or set calorie/protein targets.",
  },
  recovery: {
    label: "Recovery (daily subjective check-ins: energy, soreness, fatigue, diet adherence)",
    hint: "Help them log a check-in or interpret recovery trends.",
  },
  body: {
    label: "Body (body weight, measurements, body fat)",
    hint: "Help them log weight or measurements and interpret trends.",
  },
  lifestyle: {
    label: "Lifestyle (sleep, stress, steps, hydration, menstrual cycle)",
    hint: "Help them log sleep/stress/hydration and interpret the data.",
  },
  coach: {
    label: "AI Coach (plan generation and Q&A)",
    hint: "They are already in the coach area — plan changes are very welcome here.",
  },
  settings: {
    label: "Settings (athlete profile and nutrition targets)",
    hint: "This is the profile screen — profile and target updates will be visible immediately.",
  },
};

/** Compose the full context pack (profile + active split + recent logs). */
export async function buildAgentContext(userId: string): Promise<string> {
  const [user, activePlan, workouts, nutrition, bodyWeights, measurements, recovery, sleep, lifestyle] =
    await Promise.all([
      prisma.user.findUnique({ where: { id: userId } }),
      prisma.aIPlan.findFirst({
        where: { userId, active: true, kind: "split" },
        include: { days: { include: { exercises: { orderBy: { order: "asc" } } }, orderBy: { dayNumber: "asc" } } },
      }),
      prisma.workout.findMany({ where: { userId }, orderBy: { date: "desc" }, take: 7, include: { sets: true } }),
      prisma.nutritionLog.findMany({ where: { userId }, orderBy: { date: "desc" }, take: 14 }),
      prisma.bodyWeightLog.findMany({ where: { userId }, orderBy: { date: "desc" }, take: 14 }),
      prisma.measurementLog.findMany({ where: { userId }, orderBy: { date: "desc" }, take: 3 }),
      prisma.recoveryLog.findMany({ where: { userId }, orderBy: { date: "desc" }, take: 7 }),
      prisma.sleepLog.findMany({ where: { userId }, orderBy: { date: "desc" }, take: 7 }),
      prisma.lifestyleLog.findMany({ where: { userId }, orderBy: { date: "desc" }, take: 7 }),
    ]);

  const sections: string[] = [];

  // --- profile ---
  sections.push(
    [
      "PROFILE",
      `Age: ${user?.age ?? "n/a"} · Sex: ${user?.sex ?? "n/a"} · Height: ${user?.heightCm ?? "n/a"} cm · Training years: ${user?.trainingYears ?? "n/a"}`,
      `Goals: ${user?.goals ?? "n/a"}`,
      `Preferred split: ${user?.preferredSplit ?? "n/a"} · Equipment: ${user?.gymEquipment ?? "unknown"}`,
      `Targets: ${user?.dailyCalorieTarget ?? "n/a"} kcal/day · ${user?.dailyProteinTarget ?? "n/a"} g protein/day`,
    ].join("\n"),
  );

  // --- active split (what the Today tab runs from) ---
  if (activePlan) {
    const planLines = [`ACTIVE SPLIT (title: ${activePlan.title ?? "Untitled"})`];
    for (const d of activePlan.days) {
      planLines.push(`Day ${d.dayNumber} — ${d.name ?? "Workout"}${d.focus ? ` (${d.focus})` : ""}`);
      for (const e of d.exercises) {
        const w = e.weightKg != null ? ` @${e.weightKg}kg` : "";
        const r = e.rpe != null ? ` RPE${e.rpe}` : "";
        const rest = e.restSec != null ? ` rest ${e.restSec}s` : "";
        planLines.push(`  - ${e.name} (${e.muscleGroup ?? "?"}): ${e.sets}×${e.reps}${w}${r}${rest} [${e.status}]`);
      }
    }
    sections.push(planLines.join("\n"));
  } else {
    sections.push("ACTIVE SPLIT: none yet — they should build one (use regenerate_split) before today's page has content.");
  }

  // --- training ---
  const wLines = workouts.map((w) => {
    const sets = w.sets
      .map((s) => `${s.exercise} ${s.setNumber}×${s.reps} @${s.weightKg ?? 0}kg${s.rpe != null ? ` RPE${s.rpe}` : ""}`)
      .join("; ");
    return `${day(w.date)} — ${w.name ?? "Workout"}: ${sets || "no sets"}`;
  });
  sections.push(`TRAINING (last ${workouts.length} workouts)\n${wLines.join("\n") || "no workouts logged yet"}`);

  // --- nutrition ---
  const nLines = nutrition.map((n) => `${day(n.date)}: ${n.calories} kcal · ${n.protein}g protein · ${n.carbs ?? "?"}g carbs · ${n.fat ?? "?"}g fat`);
  sections.push(`NUTRITION (last ${nutrition.length} days)\n${nLines.join("\n") || "no nutrition logged yet"}`);

  // --- body ---
  const wLines2 = bodyWeights.map((b) => `${day(b.date)}: ${b.weightKg} kg`);
  const m = measurements[0];
  sections.push(
    `BODY WEIGHT (last ${bodyWeights.length} entries)\n${wLines2.join("\n") || "no weigh-ins yet"}\n\n` +
      `LATEST MEASUREMENTS: waist ${m?.waistCm ?? "n/a"}cm · chest ${m?.chestCm ?? "n/a"}cm · arm ${m?.armCm ?? "n/a"}cm · thigh ${m?.thighCm ?? "n/a"}cm · body fat ${m?.bodyFatPct ?? "n/a"}%`,
  );

  // --- recovery + sleep + lifestyle ---
  const rLines = recovery.map((r) => `${day(r.date)}: energy ${r.energy ?? "?"}/10 · soreness ${r.soreness ?? "?"}/10 · fatigue ${r.fatigue ?? "?"}/10 · adherence ${r.dietAdherence ?? "?"}/10`);
  sections.push(`RECOVERY (last ${recovery.length} days)\n${rLines.join("\n") || "no check-ins yet"}`);
  const sLines = sleep.map((s) => `${day(s.date)}: ${s.hours}h${s.quality != null ? ` (quality ${s.quality}/10)` : ""}`);
  sections.push(`SLEEP (last ${sleep.length} nights)\n${sLines.join("\n") || "no sleep logged yet"}`);
  const lLines = lifestyle.map((l) => `${day(l.date)}: stress ${l.stress ?? "?"}/10 · steps ${l.steps ?? "?"} · water ${l.hydrationL ?? "?"}L${l.menstrual ? ` · ${l.menstrual}` : ""}`);
  sections.push(`LIFESTYLE (last ${lifestyle.length} days)\n${lLines.join("\n") || "no lifestyle logs yet"}`);

  return sections.join("\n\n");
}
