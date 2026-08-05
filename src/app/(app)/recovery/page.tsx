import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatDateFull, formatNumber } from "@/lib/utils";
import { Badge, Card, EmptyState, SectionHeader, Stat } from "@/components/ui";
import { RecoveryRadar } from "@/components/charts";
import { RecoveryForm } from "./recovery-form";

export const metadata: Metadata = { title: "Recovery" };

export default async function RecoveryPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  const userId = session.user.id;

  const logs = await prisma.recoveryLog.findMany({
    where: { userId },
    orderBy: { date: "desc" },
    take: 30,
  });

  const week = logs.slice(0, 7);
  const avg = (arr: (number | null | undefined)[]) => {
    const v = arr.filter((x): x is number => typeof x === "number");
    return v.length ? Math.round((v.reduce((s, x) => s + x, 0) / v.length) * 10) / 10 : null;
  };

  const radarPoints = [
    { metric: "Energy", value: avg(week.map((l) => l.energy)) ?? 0 },
    { metric: "Soreness", value: avg(week.map((l) => l.soreness)) ?? 0 },
    { metric: "Fatigue", value: avg(week.map((l) => l.fatigue)) ?? 0 },
    { metric: "Joints", value: avg(week.map((l) => l.jointNiggles)) ?? 0 },
    { metric: "Adherence", value: avg(week.map((l) => l.dietAdherence)) ?? 0 },
    { metric: "Hunger", value: avg(week.map((l) => l.hunger)) ?? 0 },
    { metric: "Digestion", value: avg(week.map((l) => l.digestion)) ?? 0 },
  ];

  const recoveryScore =
    week.length >= 3
      ? (() => {
          const energy = avg(week.map((l) => l.energy)) ?? 0;
          const fatigue = avg(week.map((l) => l.fatigue)) ?? 0;
          const soreness = avg(week.map((l) => l.soreness)) ?? 0;
          const joints = avg(week.map((l) => l.jointNiggles)) ?? 0;
          return Math.max(0, Math.min(10, Math.round((energy - fatigue * 0.4 - soreness * 0.3 - joints * 0.3 + 4.5) * 10) / 10));
        })()
      : null;

  return (
    <>
      <SectionHeader
        title="Recovery"
        description="Subjective readiness matters as much as the numbers. Log how you feel — the coach uses this to dose your training."
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat
          label="Recovery score"
          value={recoveryScore !== null ? `${formatNumber(recoveryScore)}/10` : "—"}
          sub={week.length >= 3 ? "7-day composite" : "log at least 3 days for a score"}
        />
        <Stat label="Avg energy" value={avg(week.map((l) => l.energy)) !== null ? `${formatNumber(avg(week.map((l) => l.energy)))}/10` : "—"} sub="last 7 days" />
        <Stat label="Avg soreness" value={avg(week.map((l) => l.soreness)) !== null ? `${formatNumber(avg(week.map((l) => l.soreness)))}/10` : "—"} sub="last 7 days" />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card title="Log how you feel" subtitle="Rate each metric from 1 (low) to 10 (high)">
          <RecoveryForm />
        </Card>

        <Card title="Weekly averages" subtitle="Your last 7 days at a glance">
          {week.length >= 2 ? (
            <RecoveryRadar points={radarPoints} />
          ) : (
            <EmptyState title="Not enough data" body="Your readiness radar fills in as you log recovery days." />
          )}
        </Card>
      </div>

      <div className="mt-6">
        <Card title="Recovery history" subtitle={`${logs.length} logged days`}>
          {logs.length === 0 ? (
            <EmptyState title="No recovery logs yet" body="Daily subjective logs build the picture the AI coach uses." />
          ) : (
            <ul className="divide-y divide-stone-100">
              {logs.map((l) => (
                <li key={l.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                  <span className="font-medium text-stone-800">{formatDateFull(l.date)}</span>
                  <span className="flex flex-wrap gap-1.5">
                    {l.energy !== null && <Badge tone="teal">Energy {l.energy}</Badge>}
                    {l.soreness !== null && <Badge tone="neutral">Sore {l.soreness}</Badge>}
                    {l.fatigue !== null && <Badge tone="amber">Fatigue {l.fatigue}</Badge>}
                    {l.jointNiggles !== null && l.jointNiggles > 0 && <Badge tone="red">Joints {l.jointNiggles}</Badge>}
                    {l.dietAdherence !== null && <Badge>Adherence {l.dietAdherence}</Badge>}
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
