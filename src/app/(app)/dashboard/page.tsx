import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { rollingBodyWeight, weeklyVolumeByMuscleGroup } from "@/lib/stats";
import { formatDateFull, formatNumber } from "@/lib/utils";
import { Badge, Card, SectionHeader, Stat } from "@/components/ui";
import { BodyWeightChart, VolumeChart } from "@/components/charts";
import { Decor } from "@/components/logo";
import { Bot, Dumbbell } from "lucide-react";

export const metadata: Metadata = { title: "Dashboard" };

function greeting(name?: string | null) {
  const h = new Date().getHours();
  const g = h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
  return `${g}${name ? `, ${name.split(" ")[0]}` : ""}`;
}

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  const userId = session.user.id;

  const now = new Date();
  const [user, weights, workouts, sleepLogs, nutritionLogs, recoveryLogs, latestWorkout] =
    await Promise.all([
      prisma.user.findUnique({ where: { id: userId }, select: { name: true, dailyProteinTarget: true } }),
      prisma.bodyWeightLog.findMany({ where: { userId }, orderBy: { date: "asc" }, take: 60 }),
      prisma.workout.findMany({
        where: { userId, date: { gte: new Date(now.getTime() - 70 * 864e5) } },
        select: { id: true, date: true, name: true, sets: true },
        orderBy: { date: "desc" },
      }),
      prisma.sleepLog.findMany({ where: { userId }, orderBy: { date: "desc" }, take: 14 }),
      prisma.nutritionLog.findMany({ where: { userId }, orderBy: { date: "desc" }, take: 14 }),
      prisma.recoveryLog.findMany({ where: { userId }, orderBy: { date: "desc" }, take: 14 }),
      prisma.workout.findFirst({ where: { userId }, orderBy: { date: "desc" }, include: { sets: true } }),
    ]);

  const rolling = rollingBodyWeight(weights);
  const currentWeight = rolling[rolling.length - 1];
  const weekAgo = rolling[Math.max(0, rolling.length - 8)];

  const sets = workouts.flatMap((w) => w.sets.map((s) => ({ ...s, workout: { id: w.id, date: w.date } })));
  const volume = weeklyVolumeByMuscleGroup(sets, 8);
  const lastWeekVolume = volume.groups.reduce((sum, g) => sum + (g.data[g.data.length - 1]?.volume ?? 0), 0);

  const avg = (arr: (number | null | undefined)[]) => {
    const v = arr.filter((x): x is number => typeof x === "number");
    return v.length ? v.reduce((s, x) => s + x, 0) / v.length : null;
  };
  const avgSleep = avg(sleepLogs.map((s) => s.hours));
  const avgProtein = avg(nutritionLogs.map((n) => n.protein));
  const avgEnergy = avg(recoveryLogs.map((r) => r.energy));
  const workoutsThisWeek = workouts.filter(
    (w) => w.date.getTime() > now.getTime() - 7 * 864e5,
  ).length;

  const latestWorkoutVolume = latestWorkout?.sets.reduce((s, x) => s + (x.weightKg ?? 0) * x.reps, 0) ?? 0;

  return (
    <div className="relative">
      <Decor count={3} />
      <SectionHeader title={greeting(user?.name)} description={formatDateFull(new Date())} />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Stat
          label="Body weight"
          value={currentWeight ? `${formatNumber(currentWeight.rollingAvg)} kg` : "—"}
          sub={
            weekAgo && currentWeight?.rollingAvg
              ? `${(currentWeight.rollingAvg - (weekAgo.rollingAvg ?? currentWeight.rollingAvg)).toFixed(1)} kg vs 7d ago`
              : "Log your first weigh-in"
          }
        />
        <Stat label="Weekly volume" value={lastWeekVolume ? `${Math.round(lastWeekVolume).toLocaleString()} kg` : "—"} sub="total tonnage" />
        <Stat label="Workouts / 7d" value={workoutsThisWeek} sub="logged sessions" />
        <Stat label="Avg sleep" value={avgSleep ? `${formatNumber(avgSleep)} h` : "—"} sub="last 14 nights" />
        <Stat label="Avg protein" value={avgProtein ? `${Math.round(avgProtein)} g` : "—"} sub="per day, last 14 days" />
        <Stat label="Avg energy" value={avgEnergy ? `${formatNumber(avgEnergy)}/10` : "—"} sub="subjective, last 14 days" />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card title="Body weight trend" subtitle="Daily weigh-ins with a 7-day rolling average to smooth fluctuation">
          {rolling.length >= 2 ? (
            <BodyWeightChart points={rolling.slice(-30)} />
          ) : (
            <p className="py-10 text-center text-sm text-stone-400">
              Log body weight on the Nutrition page to see your trend here.
            </p>
          )}
        </Card>

        <Card title="Weekly volume by muscle group" subtitle="Total tonnage (weight × reps), last 8 weeks">
          {sets.length > 0 ? (
            <VolumeChart weeks={volume.weeks} groups={volume.groups} />
          ) : (
            <p className="py-10 text-center text-sm text-stone-400">
              Log your first workout on the Training page to populate this chart.
            </p>
          )}
        </Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card
          className="lg:col-span-2"
          title="Latest workout"
          subtitle={latestWorkout ? formatDateFull(latestWorkout.date) : "No sessions yet"}
          action={
            <Link href="/training" className="text-xs font-medium text-teal-700 hover:underline">
              Log workout →
            </Link>
          }
        >
          {latestWorkout ? (
            <div>
              <div className="mb-4 flex flex-wrap items-center gap-2">
                <Badge tone="teal">{latestWorkout.sets.length} sets</Badge>
                <Badge tone="neutral">{Math.round(latestWorkoutVolume).toLocaleString()} kg volume</Badge>
                {latestWorkout.name && <Badge>{latestWorkout.name}</Badge>}
              </div>
              <ul className="space-y-2">
                {[...new Map(latestWorkout.sets.map((s) => [s.exercise, s])).values()].map((s) => (
                  <li key={s.id} className="flex items-center justify-between border-b border-stone-100 pb-2 text-sm last:border-0 last:pb-0">
                    <span className="font-medium text-stone-800">{s.exercise}</span>
                    <span className="text-xs text-stone-500">{s.muscleGroup}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="py-8 text-center text-sm text-stone-400">
              Your most recent session will appear here. Head to Training to log your first workout.
            </p>
          )}
        </Card>

        <Card title="AI coach" subtitle="Plans built from your live data" className="flex flex-col">
          <div className="flex flex-1 flex-col">
            <p className="text-sm leading-6 text-stone-500">
              Generate a training split or nutrition plan grounded in the last 8 weeks of your tracked
              training, recovery and body composition.
            </p>
            <div className="mt-4 space-y-2">
              <Link
                href="/coach"
                className="press-3d flex items-center justify-between rounded-lg border border-stone-200 bg-white px-3.5 py-2.5 text-sm font-medium text-stone-800 transition-colors hover:border-teal-600 hover:bg-teal-50 [--press-color:rgba(215,201,163,0.9)]"
              >
                <span className="flex items-center gap-2">
                  <Bot className="size-4 text-teal-700" /> Ask the coach
                </span>
                →
              </Link>
              <Link
                href="/coach?mode=split"
                className="press-3d flex items-center justify-between rounded-lg border border-stone-200 bg-white px-3.5 py-2.5 text-sm font-medium text-stone-800 transition-colors hover:border-teal-600 hover:bg-teal-50 [--press-color:rgba(215,201,163,0.9)]"
              >
                <span className="flex items-center gap-2">
                  <Dumbbell className="size-4 text-teal-700" /> Generate a split
                </span>
                →
              </Link>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
