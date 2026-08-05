import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { weeklyVolumeByMuscleGroup } from "@/lib/stats";
import { jsonError } from "@/lib/utils";

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return jsonError("Unauthorized", 401);

  const weeks = Math.min(Number(new URL(req.url).searchParams.get("weeks") ?? 8), 16);

  const workouts = await prisma.workout.findMany({
    where: { userId: session.user.id },
    select: { id: true, date: true, sets: true },
  });

  const sets = workouts.flatMap((w) => w.sets.map((s) => ({ ...s, workout: { id: w.id, date: w.date } })));
  const data = weeklyVolumeByMuscleGroup(sets, weeks);

  return Response.json(data);
}
