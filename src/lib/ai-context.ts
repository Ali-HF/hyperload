import { prisma } from "@/lib/prisma";
import {
  detectPlateaus,
  daysAgo,
  recent,
  rollingBodyWeight,
  weeklyNutrition,
  weeklyVolumeByMuscleGroup,
} from "@/lib/stats";

export interface AiContext {
  profile: string;
  training: string;
  nutrition: string;
  recovery: string;
  body: string;
}

/**
 * Assemble the user's live data into a markdown context pack so the AI
 * coach reasons from actual tracked metrics, not generic advice.
 */
export async function buildAiContext(userId: string): Promise<AiContext> {
  const [user, workouts, nutritionLogs, bodyWeights, recoveryLogs, sleepLogs, measurements] =
    await Promise.all([
      prisma.user.findUnique({ where: { id: userId } }),
      prisma.workout.findMany({
        where: { userId },
        orderBy: { date: "desc" },
        take: 30,
        include: { sets: true },
      }),
      prisma.nutritionLog.findMany({ where: { userId }, orderBy: { date: "desc" }, take: 21 }),
      prisma.bodyWeightLog.findMany({ where: { userId }, orderBy: { date: "desc" }, take: 30 }),
      prisma.recoveryLog.findMany({ where: { userId }, orderBy: { date: "desc" }, take: 14 }),
      prisma.sleepLog.findMany({ where: { userId }, orderBy: { date: "desc" }, take: 14 }),
      prisma.measurementLog.findMany({ where: { userId }, orderBy: { date: "desc" }, take: 5 }),
    ]);

  const allSets = workouts.flatMap((w) => w.sets.map((s) => ({ ...s, workout: { id: w.id, date: w.date } })));
  const recentSets = allSets.slice(0, 200);
  const volume = weeklyVolumeByMuscleGroup(allSets, 4);
  const plateaus = detectPlateaus(recentSets).filter((p) => p.trend === "plateau").slice(0, 4);

  const profile = buildProfile(user);
  const training = buildTraining(workouts, volume, plateaus);
  const nutrition = buildNutrition(nutritionLogs, bodyWeights);
  const recovery = buildRecovery(recoveryLogs, sleepLogs);
  const body = buildBody(bodyWeights, measurements);

  return { profile, training, nutrition, recovery, body };
}

function buildProfile(user: Awaited<ReturnType<typeof prisma.user.findUnique>>): string {
  if (!user) return "No profile set.";
  const bits = [
    `Age: ${user.age ?? "n/a"}`,
    `Sex: ${user.sex ?? "n/a"}`,
    `Height: ${user.heightCm ?? "n/a"} cm`,
    `Training experience: ${user.trainingYears ?? "n/a"} years`,
    `Goals: ${user.goals ?? "n/a"}`,
    `Preferred split: ${user.preferredSplit ?? "n/a"}`,
    `Available equipment: ${user.gymEquipment ?? "unknown"}`,
    `Calorie target: ${user.dailyCalorieTarget ?? "n/a"} kcal/day`,
    `Protein target: ${user.dailyProteinTarget ?? "n/a"} g/day`,
  ];
  return bits.join(" · ");
}

interface WorkoutWithSets {
  id: string;
  date: Date;
  name: string | null;
  sets: {
    exercise: string;
    muscleGroup: string;
    setNumber: number;
    reps: number;
    weightKg: number | null;
    rpe: number | null;
    rir: number | null;
  }[];
}

function buildTraining(
  workouts: WorkoutWithSets[],
  volume: ReturnType<typeof weeklyVolumeByMuscleGroup>,
  plateaus: { exercise: string; sessions: number; changePct: number | null; advice: string }[],
): string {
  const recentW = workouts.slice(0, 6).map((w) => {
    const sets = w.sets
      .map((s) => `${s.exercise} ${s.setNumber}×${s.reps} @${s.weightKg ?? 0}kg (RPE ${s.rpe ?? "?"}, RIR ${s.rir ?? "?"})`)
      .join("; ");
    return `${daysAgo(w.date)}d ago — ${w.name ?? "Workout"}: ${sets || "no sets"}`;
  });
  const volLines = volume.groups.map((g) => {
    const recent4 = g.data.slice(-4).map((d) => `${d.week.slice(5)}:${d.volume}kg`).join(", ");
    return `${g.label}: ${recent4}`;
  });
  const plateauLines = plateaus.map((p) => `${p.exercise} (${p.sessions} sessions, ${p.changePct ?? "?"}%)`);
  return [
    `Last 6 workouts:`,
    ...recentW,
    ``,
    `Weekly tonnage per muscle group (last 4 weeks, week:kg):`,
    ...volLines,
    ``,
    `Possible plateaus: ${plateauLines.length ? plateauLines.join("; ") : "none detected"}`,
  ].join("\n");
}

function buildNutrition(
  nutritionLogs: Awaited<ReturnType<typeof prisma.nutritionLog.findMany>>,
  bodyWeights: Awaited<ReturnType<typeof prisma.bodyWeightLog.findMany>>,
): string {
  const weekly = weeklyNutrition(nutritionLogs, 2);
  const last = weekly[weekly.length - 1];
  const weight = bodyWeights[0];
  return [
    `Last 2 weeks average daily intake — calories: ${last?.calories ?? "n/a"}, protein: ${last?.protein ?? "n/a"}g, carbs: ${last?.carbs ?? "n/a"}g, fat: ${last?.fat ?? "n/a"}g`,
    `Current body weight: ${weight?.weightKg ?? "n/a"} kg (last logged ${weight ? daysAgo(weight.date) + "d ago" : "never"})`,
    `Logs: ${nutritionLogs.length} nutrition days, ${bodyWeights.length} weigh-ins in the window`,
  ].join("\n");
}

function buildRecovery(
  recoveryLogs: Awaited<ReturnType<typeof prisma.recoveryLog.findMany>>,
  sleepLogs: Awaited<ReturnType<typeof prisma.sleepLog.findMany>>,
): string {
  const avg = (arr: (number | null | undefined)[]) => {
    const v = arr.filter((x): x is number => typeof x === "number");
    return v.length ? Math.round((v.reduce((s, x) => s + x, 0) / v.length) * 10) / 10 : null;
  };
  const r = recent(recoveryLogs, 7);
  const s = recent(sleepLogs, 7);
  return [
    `Recovery (1–10, last 7 days averages): energy ${avg(r.map((x) => x.energy))}, soreness ${avg(r.map((x) => x.soreness))}, fatigue ${avg(r.map((x) => x.fatigue))}, joint niggles ${avg(r.map((x) => x.jointNiggles))}, diet adherence ${avg(r.map((x) => x.dietAdherence))}`,
    `Sleep: avg ${avg(s.map((x) => x.hours))} h/night, quality ${avg(s.map((x) => x.quality))}/10 (last 7 nights)`,
  ].join("\n");
}

function buildBody(
  bodyWeights: Awaited<ReturnType<typeof prisma.bodyWeightLog.findMany>>,
  measurements: Awaited<ReturnType<typeof prisma.measurementLog.findMany>>,
): string {
  const rolling = rollingBodyWeight(bodyWeights);
  const last = rolling[rolling.length - 1];
  const m = measurements[0];
  const trend =
    rolling.length >= 7 && last?.rollingAvg
      ? `${(last.rollingAvg - (rolling[rolling.length - 8]?.rollingAvg ?? last.rollingAvg)).toFixed(1)} kg vs 7 days ago`
      : "insufficient data for trend";
  return [
    `Body weight (7-day rolling average): ${last?.rollingAvg ?? "n/a"} kg (${trend})`,
    `Latest measurements — waist ${m?.waistCm ?? "n/a"}cm, chest ${m?.chestCm ?? "n/a"}cm, arm ${m?.armCm ?? "n/a"}cm, thigh ${m?.thighCm ?? "n/a"}cm, body fat ${m?.bodyFatPct ?? "n/a"}% (${m?.method ?? "n/a"})`,
  ].join("\n");
}
