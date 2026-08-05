import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatNumber } from "@/lib/utils";
import { Card, EmptyState, SectionHeader, Stat } from "@/components/ui";
import { MeasurementsChart } from "@/components/charts";
import { MediaUpload } from "@/components/media-upload";
import { MediaGallery } from "@/components/media-gallery";
import { MeasurementsForm } from "./measurements-form";

export const metadata: Metadata = { title: "Body" };

export default async function BodyPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  const userId = session.user.id;

  const [photos, measurements] = await Promise.all([
    prisma.media.findMany({ where: { userId, type: "progressPhoto" }, orderBy: { date: "desc" }, take: 24 }),
    prisma.measurementLog.findMany({ where: { userId }, orderBy: { date: "asc" }, take: 120 }),
  ]);

  const latest = measurements[measurements.length - 1];
  const first = measurements[0];

  const delta = (field: "waistCm" | "bodyFatPct") =>
    latest?.[field] != null && first?.[field] != null
      ? Math.round((latest[field]! - first[field]!) * 10) / 10
      : null;

  return (
    <>
      <SectionHeader
        title="Body composition"
        description="Photos and measurements tell the truth the scale hides. Log consistently — same time, same conditions."
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat
          label="Waist"
          value={latest?.waistCm ? `${formatNumber(latest.waistCm)} cm` : "—"}
          sub={delta("waistCm") !== null ? `${delta("waistCm")! > 0 ? "+" : ""}${delta("waistCm")} cm since first log` : "log measurements to track"}
        />
        <Stat
          label="Body fat"
          value={latest?.bodyFatPct ? `${formatNumber(latest.bodyFatPct)}%` : "—"}
          sub={delta("bodyFatPct") !== null ? `${delta("bodyFatPct")! > 0 ? "+" : ""}${delta("bodyFatPct")} pts since first log` : latest?.method ? `via ${latest.method}` : "no body-fat data"}
        />
        <Stat
          label="Measurements logged"
          value={measurements.length}
          sub="total entries"
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-2" title="Add progress photo" subtitle="Morning, fasted, consistent lighting">
          <MediaUpload type="progressPhoto" label="Choose a photo" hint="morning fasted" accept="image/*" />
        </Card>

        <Card className="lg:col-span-3" title="Progress photos" subtitle="Your visual history">
          <MediaGallery
            items={photos.map((p) => ({ ...p, date: p.date.toISOString() }))}
            emptyTitle="No progress photos yet"
            emptyBody="Add your first photo — a consistent series is the most honest progress metric."
          />
        </Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-2" title="Log measurements" subtitle="Tape measurements & body fat %">
          <MeasurementsForm />
        </Card>

        <Card className="lg:col-span-3" title="Measurement trend" subtitle="Waist and body fat over time">
          {measurements.length >= 2 ? (
            <MeasurementsChart
              points={measurements.map((m) => ({
                date: m.date.toISOString(),
                waistCm: m.waistCm,
                bodyFatPct: m.bodyFatPct,
              }))}
            />
          ) : (
            <EmptyState title="Not enough data" body="Log two or more measurement sessions to see the trend." />
          )}
        </Card>
      </div>
    </>
  );
}
