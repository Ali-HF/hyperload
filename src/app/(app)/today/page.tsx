import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SectionHeader } from "@/components/ui";
import { TodayClient } from "./today-client";

export const metadata: Metadata = { title: "Today's Workout" };

export default async function TodayPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  const userId = session.user.id;

  const plan = await prisma.aIPlan.findFirst({
    where: { userId, active: true, kind: "split" },
    include: {
      days: {
        include: { exercises: { orderBy: { order: "asc" } } },
        orderBy: { dayNumber: "asc" },
      },
    },
  });

  return (
    <>
      <SectionHeader
        title="Today's Workout"
        description="Your active plan, one tap per movement. Checking an exercise logs it to Training automatically."
      />
      <TodayClient
        plan={
          plan
            ? {
                id: plan.id,
                title: plan.title ?? "Training split",
                days: plan.days.map((d) => ({
                  id: d.id,
                  dayNumber: d.dayNumber,
                  name: d.name ?? `Day ${d.dayNumber}`,
                  focus: d.focus,
                  exercises: d.exercises.map((e) => ({
                    id: e.id,
                    name: e.name,
                    muscleGroup: e.muscleGroup,
                    sets: e.sets,
                    reps: e.reps,
                    weightKg: e.weightKg,
                    rpe: e.rpe,
                    restSec: e.restSec,
                    status: e.status,
                    feeling: e.feeling,
                  })),
                })),
              }
            : null
        }
      />
    </>
  );
}
