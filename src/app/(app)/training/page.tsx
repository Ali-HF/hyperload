import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { weeklyVolumeByMuscleGroup } from "@/lib/stats";
import { formatDateFull, formatNumber } from "@/lib/utils";
import { Badge, Card, EmptyState, SectionHeader } from "@/components/ui";
import { VolumeChart } from "@/components/charts";
import { TrainingForm } from "./training-form";
import { ProgressionPanel } from "./progression-panel";
import { DeleteWorkoutButton } from "./delete-workout";

export const metadata: Metadata = { title: "Training" };

export default async function TrainingPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  const userId = session.user.id;

  const [workouts, catalogue] = await Promise.all([
    prisma.workout.findMany({
      where: { userId },
      orderBy: { date: "desc" },
      take: 30,
      include: { sets: true },
    }),
    prisma.exercise.findMany({ select: { name: true, muscleGroup: true, equipment: true } }),
  ]);

  const sets = workouts.flatMap((w) => w.sets.map((s) => ({ ...s, workout: { id: w.id, date: w.date } })));
  const volume = weeklyVolumeByMuscleGroup(sets, 8);
  const loggedExercises = [...new Set(sets.map((s) => s.exercise))];

  return (
    <>
      <SectionHeader
        title="Training"
        description="Log sessions with exact sets, reps and weights, then watch volume and strength trends — the AI coach uses this to programme your next block."
      />

      <Card title="Log a workout" subtitle="Sets, reps, weight and RPE/RIR per exercise">
        <TrainingForm catalogue={catalogue} />
      </Card>

      <div className="mt-6">
        <Card title="Weekly volume by muscle group" subtitle="Tonnage (weight × reps) over the last 8 weeks">
          {sets.length > 0 ? (
            <VolumeChart weeks={volume.weeks} groups={volume.groups} />
          ) : (
            <EmptyState title="No volume yet" body="Volume charts appear once you log your first workout." />
          )}
        </Card>
      </div>

      <div className="mt-6">
        <ProgressionPanel loggedExercises={loggedExercises} />
      </div>

      <div className="mt-6">
        <Card title="Recent workouts" subtitle={`${workouts.length} sessions shown`}>
          {workouts.length === 0 ? (
            <EmptyState title="No workouts logged" body="Your session history will appear here." />
          ) : (
            <ul className="divide-y divide-stone-100">
              {workouts.map((w) => {
                const vol = w.sets.reduce((s, x) => s + (x.weightKg ?? 0) * x.reps, 0);
                const exercises = [...new Map(w.sets.map((s) => [s.exercise, s])).values()];
                return (
                  <li key={w.id} className="flex items-start justify-between gap-4 py-4 first:pt-0 last:pb-0">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-stone-900">{w.name || "Workout"}</p>
                        <span className="text-xs text-stone-400">{formatDateFull(w.date)}</span>
                      </div>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {exercises.slice(0, 6).map((s) => (
                          <Badge key={s.id} tone="neutral">
                            {s.exercise}
                            {s.weightKg ? ` · ${formatNumber(s.weightKg, 0)}kg` : ""}
                          </Badge>
                        ))}
                        {exercises.length > 6 && <Badge>+{exercises.length - 6} more</Badge>}
                      </div>
                      {w.notes && <p className="mt-1.5 text-xs italic text-stone-400">{w.notes}</p>}
                    </div>
                    <div className="flex shrink-0 items-center gap-3">
                      <span className="text-xs text-stone-400">{Math.round(vol).toLocaleString()} kg</span>
                      <DeleteWorkoutButton id={w.id} />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>

      <p className="mt-6 text-center text-xs text-stone-400">
        Want programming instead of logging?{" "}
        <Link href="/coach?mode=split" className="font-medium text-teal-700 hover:underline">
          Ask the AI coach for a split
        </Link>
      </p>
    </>
  );
}
