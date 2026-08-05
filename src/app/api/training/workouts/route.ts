import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { workoutSchema } from "@/lib/validators";
import { fromDateInputValue, jsonError } from "@/lib/utils";

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return jsonError("Unauthorized", 401);
  const userId = session.user.id;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError("Invalid JSON body", 400);
  }
  const parsed = workoutSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message ?? "Invalid workout data", 400);
  }
  const d = parsed.data;

  const date = d.date ? fromDateInputValue(d.date) : new Date();

  const workout = await prisma.workout.create({
    data: {
      userId,
      date,
      name: d.name || null,
      notes: d.notes || null,
      sets: {
        create: d.sets.map((s) => ({
          exercise: s.exercise,
          muscleGroup: s.muscleGroup,
          equipment: s.equipment || null,
          category: s.category || null,
          setNumber: s.setNumber,
          reps: s.reps,
          weightKg: s.weightKg ?? null,
          rpe: s.rpe ?? null,
          rir: s.rir ?? null,
          notes: s.notes || null,
        })),
      },
    },
    include: { sets: true },
  });

  return Response.json({ workout }, { status: 201 });
}

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return jsonError("Unauthorized", 401);

  const limit = Math.min(Number(new URL(req.url).searchParams.get("limit") ?? 10), 50);

  const workouts = await prisma.workout.findMany({
    where: { userId: session.user.id },
    orderBy: { date: "desc" },
    take: limit,
    include: { sets: true },
  });

  return Response.json({ workouts });
}
