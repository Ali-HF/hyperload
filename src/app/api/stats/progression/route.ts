import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { detectPlateaus, progressionForExercise } from "@/lib/stats";
import { jsonError } from "@/lib/utils";

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return jsonError("Unauthorized", 401);

  const exercise = new URL(req.url).searchParams.get("exercise");

  // Only recent history matters for trends; keep the query bounded.
  const since = new Date(Date.now() - 365 * 864e5);
  const workouts = await prisma.workout.findMany({
    where: { userId: session.user.id, date: { gte: since } },
    select: { id: true, date: true, sets: true },
  });
  const sets = workouts.flatMap((w) => w.sets.map((s) => ({ ...s, workout: { id: w.id, date: w.date } })));

  const plateaus = detectPlateaus(sets);
  const progression = exercise ? progressionForExercise(sets, exercise) : [];

  return Response.json({ plateaus, progression });
}
