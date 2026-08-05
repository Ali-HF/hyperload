import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatDateFull, formatNumber } from "@/lib/utils";
import { Badge, Card, EmptyState, SectionHeader, Stat } from "@/components/ui";
import { SleepChart } from "@/components/charts";
import { MediaUpload } from "@/components/media-upload";
import { MediaGallery } from "@/components/media-gallery";
import { LifestyleForm, SleepForm } from "./lifestyle-forms";

export const metadata: Metadata = { title: "Lifestyle" };

const PHASE_LABEL: Record<string, string> = {
  period: "Period",
  follicular: "Follicular",
  ovulation: "Ovulation",
  luteal: "Luteal",
};

export default async function LifestylePage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  const userId = session.user.id;

  const [sleepLogs, lifestyleLogs, videos] = await Promise.all([
    prisma.sleepLog.findMany({ where: { userId }, orderBy: { date: "desc" }, take: 30 }),
    prisma.lifestyleLog.findMany({ where: { userId }, orderBy: { date: "desc" }, take: 30 }),
    prisma.media.findMany({ where: { userId, type: "formVideo" }, orderBy: { date: "desc" }, take: 12 }),
  ]);

  const avg = (arr: (number | null | undefined)[]) => {
    const v = arr.filter((x): x is number => typeof x === "number");
    return v.length ? Math.round((v.reduce((s, x) => s + x, 0) / v.length) * 10) / 10 : null;
  };

  const avgSleep = avg(sleepLogs.slice(0, 7).map((s) => s.hours));
  const avgStress = avg(lifestyleLogs.slice(0, 7).map((l) => l.stress));
  const avgSteps = avg(lifestyleLogs.slice(0, 7).map((l) => l.steps));

  return (
    <>
      <SectionHeader
        title="Lifestyle"
        description="Sleep, stress, steps and hydration shape how well your training and nutrition actually land."
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Avg sleep / 7d" value={avgSleep !== null ? `${formatNumber(avgSleep)} h` : "—"} sub="goal 7–9 h" />
        <Stat label="Avg stress / 7d" value={avgStress !== null ? `${formatNumber(avgStress)}/10` : "—"} sub="lower is better" />
        <Stat
          label="Avg steps / 7d"
          value={avgSteps !== null ? `${Math.round(avgSteps).toLocaleString()}` : "—"}
          sub="NEAT outside training"
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card title="Log sleep" subtitle="Duration and subjective quality">
          <SleepForm />
        </Card>
        <Card title="Daily check-in" subtitle="Stress, steps, hydration & menstrual phase">
          <LifestyleForm />
        </Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card title="Sleep — last 14 nights">
          {sleepLogs.length >= 2 ? (
            <SleepChart points={sleepLogs.slice(0, 14).map((s) => ({ date: s.date.toISOString(), hours: s.hours }))} />
          ) : (
            <EmptyState title="No sleep data" body="Log your sleep to see the pattern." />
          )}
        </Card>

        <Card title="Recent check-ins">
          {lifestyleLogs.length === 0 ? (
            <EmptyState title="No check-ins yet" body="Your daily lifestyle log will appear here." />
          ) : (
            <ul className="divide-y divide-stone-100">
              {lifestyleLogs.slice(0, 8).map((l) => (
                <li key={l.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
                  <span className="font-medium text-stone-800">{formatDateFull(l.date)}</span>
                  <span className="flex flex-wrap gap-1.5">
                    {l.stress !== null && <Badge tone={l.stress >= 7 ? "amber" : "neutral"}>Stress {l.stress}</Badge>}
                    {l.steps !== null && <Badge>{l.steps.toLocaleString()} steps</Badge>}
                    {l.hydrationL !== null && <Badge tone="blue">{formatNumber(l.hydrationL)} L</Badge>}
                    {l.menstrual && <Badge tone="teal">{PHASE_LABEL[l.menstrual] ?? l.menstrual}</Badge>}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-2" title="Upload form video" subtitle="Technique check-in for the coach">
          <MediaUpload type="formVideo" label="Choose a video" hint="max 25 MB" accept="video/*" />
        </Card>
        <Card className="lg:col-span-3" title="Form videos" subtitle="Review your technique over time">
          <MediaGallery
            items={videos.map((v) => ({ ...v, date: v.date.toISOString() }))}
            emptyTitle="No form videos yet"
            emptyBody="Record a working set so you — or the coach — can review your technique."
            gridClass="grid-cols-1 sm:grid-cols-2"
          />
        </Card>
      </div>
    </>
  );
}
