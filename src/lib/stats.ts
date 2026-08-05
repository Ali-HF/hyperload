import { addDays, addWeeks, differenceInCalendarDays, formatISO, startOfWeek } from "date-fns";
import type { ExerciseSet, Workout } from "@prisma/client";
import { epley } from "@/lib/utils";

export interface SetWithWorkout extends ExerciseSet {
  workout: Pick<Workout, "id" | "date">;
}

/** Per-week, per-muscle-group tonnage (weight × reps) for the last `weeks` weeks. */
export function weeklyVolumeByMuscleGroup(
  sets: SetWithWorkout[],
  weeks: number,
  now: Date = new Date(),
) {
  const buckets = new Map<string, { weekStart: string; volume: number }>();
  for (let i = weeks - 1; i >= 0; i--) {
    const start = startOfWeek(addWeeks(now, -i), { weekStartsOn: 1 });
    buckets.set(start.toISOString(), { weekStart: start.toISOString(), volume: 0 });
  }

  const perGroup = new Map<string, { label: string; data: { week: string; volume: number }[] }>();
  const weekLabel = (startIso: string) => startIso.slice(0, 10);

  for (const s of sets) {
    const weekStart = startOfWeek(s.workout.date, { weekStartsOn: 1 });
    const key = weekStart.toISOString();
    if (!buckets.has(key)) continue; // outside window
    const vol = (s.weightKg ?? 0) * s.reps;
    if (vol <= 0) continue;
    const group = s.muscleGroup || "Other";
    if (!perGroup.has(group)) {
      perGroup.set(group, {
        label: group,
        data: [...buckets.values()].map((b) => ({ week: weekLabel(b.weekStart), volume: 0 })),
      });
    }
    const entry = perGroup.get(group)!;
    const datum = entry.data.find((d) => d.week === weekLabel(key));
    if (datum) datum.volume += vol;
  }

  return {
    weeks: [...buckets.values()].map((b) => weekLabel(b.weekStart)),
    groups: [...perGroup.values()].map((g) => ({
      label: g.label,
      data: g.data.map((d) => ({ ...d, volume: Math.round(d.volume) })),
    })),
  };
}

/** Total weekly tonnage across all muscle groups. */
export function weeklyVolumeTotal(sets: SetWithWorkout[], weeks: number, now: Date = new Date()) {
  const { weeks: labels, groups } = weeklyVolumeByMuscleGroup(sets, weeks, now);
  return labels.map((week, i) => ({
    week,
    volume: groups.reduce((sum, g) => sum + (g.data[i]?.volume ?? 0), 0),
  }));
}

export interface ProgressionPoint {
  date: string;
  bestWeightKg: number;
  bestE1RM: number;
  volume: number;
}

/**
 * Per-session best performance for one exercise: heaviest set weight,
 * best Epley e1RM, and total session volume.
 */
export function progressionForExercise(sets: SetWithWorkout[], exercise: string): ProgressionPoint[] {
  const byWorkout = new Map<string, { date: Date; weight: number; e1rm: number; volume: number }>();
  for (const s of sets) {
    if (s.exercise.toLowerCase() !== exercise.toLowerCase()) continue;
    const id = s.workoutId;
    const existing = byWorkout.get(id) ?? {
      date: s.workout.date,
      weight: 0,
      e1rm: 0,
      volume: 0,
    };
    existing.weight = Math.max(existing.weight, s.weightKg ?? 0);
    existing.e1rm = Math.max(existing.e1rm, s.weightKg ? epley(s.weightKg, Math.max(s.reps, 1)) : 0);
    existing.volume += (s.weightKg ?? 0) * s.reps;
    byWorkout.set(id, existing);
  }
  return [...byWorkout.values()]
    .sort((a, b) => a.date.getTime() - b.date.getTime())
    .map((p) => ({
      date: formatISO(p.date, { representation: "date" }),
      bestWeightKg: p.weight,
      bestE1RM: Math.round(p.e1rm * 10) / 10,
      volume: Math.round(p.volume),
    }));
}

export interface PlateauResult {
  exercise: string;
  sessions: number;
  points: ProgressionPoint[];
  trend: "progressing" | "plateau" | "insufficient";
  changePct: number | null;
  advice: string;
}

/**
 * Detect plateaus: compare the best e1RM over the last half of sessions
 * vs the half before. <2% improvement over the trailing sessions → plateau.
 */
export function detectPlateaus(sets: SetWithWorkout[]): PlateauResult[] {
  const byExercise = new Map<string, ProgressionPoint[]>();
  for (const s of sets) {
    const pts = byExercise.get(s.exercise) ?? [];
    const workoutDate = s.workout.date;
    const existing = pts.find((p) => p.date === formatISO(workoutDate, { representation: "date" }));
    if (existing) {
      existing.bestE1RM = Math.max(existing.bestE1RM, s.weightKg ? epley(s.weightKg, Math.max(s.reps, 1)) : 0);
    } else {
      pts.push({
        date: formatISO(workoutDate, { representation: "date" }),
        bestWeightKg: s.weightKg ?? 0,
        bestE1RM: s.weightKg ? epley(s.weightKg, Math.max(s.reps, 1)) : 0,
        volume: (s.weightKg ?? 0) * s.reps,
      });
    }
    byExercise.set(s.exercise, pts);
  }

  const results: PlateauResult[] = [];
  for (const [exercise, points] of byExercise) {
    points.sort((a, b) => a.date.localeCompare(b.date));
    if (points.length < 3) {
      results.push({
        exercise,
        sessions: points.length,
        points,
        trend: "insufficient",
        changePct: null,
        advice: "Log at least 3 sessions for this exercise to assess progression.",
      });
      continue;
    }
    const half = Math.floor(points.length / 2);
    const firstHalf = points.slice(0, half);
    const secondHalf = points.slice(half);
    const avg = (arr: ProgressionPoint[]) =>
      arr.reduce((s, p) => s + p.bestE1RM, 0) / Math.max(arr.length, 1);
    const a = avg(firstHalf);
    const b = avg(secondHalf);
    const changePct = a > 0 ? ((b - a) / a) * 100 : null;
    const trend = changePct === null ? "insufficient" : changePct < 2 ? "plateau" : "progressing";
    results.push({
      exercise,
      sessions: points.length,
      points,
      trend,
      changePct: changePct === null ? null : Math.round(changePct * 10) / 10,
      advice:
        trend === "plateau"
          ? "Strength has stalled. Try a 2-week deload, add 2.5–5% volume, or swap to a variation (paused reps, tempo work)."
          : "Strength is trending up — keep the current progression scheme.",
    });
  }
  return results.sort((a, b) => b.sessions - a.sessions);
}

/** 7-day rolling average of body weight. */
export function rollingBodyWeight(
  entries: { date: Date; weightKg: number }[],
  now: Date = new Date(),
) {
  const sorted = [...entries].sort((a, b) => a.date.getTime() - b.date.getTime());
  if (sorted.length === 0) return [];
  const out: { date: string; weightKg: number; rollingAvg: number | null }[] = [];
  for (let i = 0; i < sorted.length; i++) {
    const window = sorted.slice(0, i + 1).filter((e) => differenceInCalendarDays(sorted[i].date, e.date) < 7);
    const rolling = window.reduce((s, e) => s + e.weightKg, 0) / window.length;
    out.push({
      date: formatISO(sorted[i].date, { representation: "date" }),
      weightKg: sorted[i].weightKg,
      rollingAvg: Math.round(rolling * 100) / 100,
    });
  }
  return out;
}

export interface WeeklyNutrition {
  week: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

/** Average daily macros per ISO week for the last `weeks` weeks. */
export function weeklyNutrition(
  logs: { date: Date; calories: number; protein: number; carbs: number | null; fat: number | null }[],
  weeks: number,
  now: Date = new Date(),
) {
  const buckets = new Map<string, { weekStart: string; c: number; p: number; car: number; f: number; n: number }>();
  for (let i = weeks - 1; i >= 0; i--) {
    const start = startOfWeek(addWeeks(now, -i), { weekStartsOn: 1 });
    buckets.set(start.toISOString(), { weekStart: start.toISOString(), c: 0, p: 0, car: 0, f: 0, n: 0 });
  }
  for (const l of logs) {
    const key = startOfWeek(l.date, { weekStartsOn: 1 }).toISOString();
    const b = buckets.get(key);
    if (!b) continue;
    b.c += l.calories;
    b.p += l.protein;
    b.car += l.carbs ?? 0;
    b.f += l.fat ?? 0;
    b.n += 1;
  }
  return [...buckets.values()].map((b) => ({
    week: b.weekStart.slice(0, 10),
    calories: b.n ? Math.round(b.c / b.n) : 0,
    protein: b.n ? Math.round(b.p / b.n) : 0,
    carbs: b.n ? Math.round(b.car / b.n) : 0,
    fat: b.n ? Math.round(b.f / b.n) : 0,
  }));
}

/** Days ago for the AI coach to reason about recency. */
export function daysAgo(date: Date, now: Date = new Date()): number {
  return differenceInCalendarDays(now, date);
}

export function recent<T extends { date: Date }>(items: T[], count: number): T[] {
  return [...items].sort((a, b) => b.date.getTime() - a.date.getTime()).slice(0, count);
}

export function movingAverage(values: number[], window: number): (number | null)[] {
  return values.map((_, i) => {
    if (i < window - 1) return null;
    const slice = values.slice(i - window + 1, i + 1);
    return Math.round((slice.reduce((s, v) => s + v, 0) / slice.length) * 10) / 10;
  });
}

/** Latest date among mixed log tables (used for "last logged" hints). */
export function latestDate(...dates: (Date | null | undefined)[]): Date | null {
  const valid = dates.filter((d): d is Date => d instanceof Date && !Number.isNaN(d.getTime()));
  if (valid.length === 0) return null;
  return new Date(Math.max(...valid.map((d) => d.getTime())));
}

export { addDays };
