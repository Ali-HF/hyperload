import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { rollingBodyWeight, weeklyNutrition } from "@/lib/stats";
import { formatDateFull, formatNumber } from "@/lib/utils";
import { Badge, Card, SectionHeader, Stat } from "@/components/ui";
import { BodyWeightChart, NutritionChart } from "@/components/charts";
import { BodyWeightForm, NutritionForm } from "./nutrition-forms";

export const metadata: Metadata = { title: "Nutrition" };

export default async function NutritionPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  const userId = session.user.id;

  const [user, nutritionLogs, bodyWeights] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId }, select: { dailyCalorieTarget: true, dailyProteinTarget: true } }),
    prisma.nutritionLog.findMany({ where: { userId }, orderBy: { date: "desc" }, take: 90 }),
    prisma.bodyWeightLog.findMany({ where: { userId }, orderBy: { date: "asc" }, take: 90 }),
  ]);

  const rolling = rollingBodyWeight(bodyWeights);
  const weekly = weeklyNutrition(nutritionLogs, 8);
  const lastWeek = weekly[weekly.length - 1];
  const today = nutritionLogs[0]?.date
    ? new Date(nutritionLogs[0].date).toDateString() === new Date().toDateString()
    : false;
  const latest = nutritionLogs[0];

  const proteinTarget = user?.dailyProteinTarget;
  const todayProtein = today ? latest?.protein ?? null : null;

  return (
    <>
      <SectionHeader
        title="Nutrition"
        description="Log daily calories and macros with protein as the priority, and let the 7-day rolling average reveal your true weight trend."
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat
          label="7-day avg weight"
          value={rolling.length ? `${formatNumber(rolling[rolling.length - 1].rollingAvg)} kg` : "—"}
          sub={
            rolling.length >= 8
              ? `${(rolling[rolling.length - 1].rollingAvg! - rolling[rolling.length - 8].rollingAvg!).toFixed(1)} kg over the last week`
              : "Weigh in regularly for the average"
          }
        />
        <Stat
          label="Avg calories / day"
          value={lastWeek?.calories ? lastWeek.calories.toLocaleString() : "—"}
          sub={user?.dailyCalorieTarget ? `target ${user.dailyCalorieTarget.toLocaleString()}` : "last 8 weeks"}
        />
        <Stat
          label="Avg protein / day"
          value={lastWeek?.protein ? `${lastWeek.protein} g` : "—"}
          sub={
            proteinTarget
              ? `target ${proteinTarget} g`
              : todayProtein !== null
                ? `today: ${todayProtein} g`
                : "last 8 weeks"
          }
        />
      </div>

      {todayProtein !== null && proteinTarget ? (
        <div className="mt-4">
          <Card title="Protein target — today">
            <div className="flex items-center gap-4">
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-stone-100">
                <div
                  className="h-full rounded-full bg-teal-600 transition-all"
                  style={{ width: `${Math.min(100, (todayProtein / proteinTarget) * 100)}%` }}
                />
              </div>
              <span className="text-sm tabular-nums text-stone-600">
                {todayProtein} / {proteinTarget} g
                {todayProtein >= proteinTarget && " ✓"}
              </span>
            </div>
          </Card>
        </div>
      ) : null}

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card title="Log today's intake" subtitle="Calories and macros">
          <NutritionForm />
        </Card>
        <Card title="Log body weight" subtitle="Best taken fasted, first thing in the morning">
          <BodyWeightForm />
        </Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card title="Body weight trend" subtitle="Daily weigh-ins vs 7-day rolling average">
          {rolling.length >= 2 ? (
            <BodyWeightChart points={rolling.slice(-30)} />
          ) : (
            <p className="py-10 text-center text-sm text-stone-400">Log a few weigh-ins to see the trend.</p>
          )}
        </Card>
        <Card title="Weekly intake averages" subtitle="Average calories and protein per week">
          {weekly.some((w) => w.calories > 0) ? (
            <NutritionChart points={weekly} />
          ) : (
            <p className="py-10 text-center text-sm text-stone-400">Log nutrition entries to populate this chart.</p>
          )}
        </Card>
      </div>

      <div className="mt-6">
        <Card title="Recent entries" subtitle={`${nutritionLogs.length} logged days`}>
          {nutritionLogs.length === 0 ? (
            <p className="py-8 text-center text-sm text-stone-400">Your nutrition history will appear here.</p>
          ) : (
            <ul className="divide-y divide-stone-100">
              {nutritionLogs.slice(0, 10).map((n) => (
                <li key={n.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
                  <span className="font-medium text-stone-800">{formatDateFull(n.date)}</span>
                  <span className="flex flex-wrap gap-1.5">
                    <Badge tone="neutral">{n.calories.toLocaleString()} kcal</Badge>
                    <Badge tone="teal">{n.protein} g protein</Badge>
                    {n.carbs !== null && <Badge>{n.carbs} g carbs</Badge>}
                    {n.fat !== null && <Badge>{n.fat} g fat</Badge>}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
