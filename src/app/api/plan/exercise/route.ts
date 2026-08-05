import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { jsonError } from "@/lib/utils";
import { z } from "zod";

const schema = z
  .object({
    exerciseId: z.string().min(1),
    status: z.enum(["done", "pending"]).optional(),
    feeling: z.enum(["easy", "good", "tough", "failed"]).optional(),
  })
  .refine((v) => v.status !== undefined || v.feeling !== undefined, {
    message: "Provide a status or a feeling",
  });

function parseTargetReps(reps: string): number {
  const n = parseInt(reps.split("-")[0] ?? "8", 10);
  return Number.isNaN(n) || n < 1 ? 8 : n;
}

export async function PATCH(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return jsonError("Unauthorized", 401);
  const userId = session.user.id;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError("Invalid JSON body", 400);
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) return jsonError("Invalid input", 400);

  const { exerciseId, status, feeling } = parsed.data;

  const exercise = await prisma.planExercise.findUnique({
    where: { id: exerciseId },
    include: { planDay: { include: { plan: { select: { userId: true, title: true } } } } },
  });
  if (!exercise || exercise.planDay.plan.userId !== userId) return jsonError("Not found", 404);

  const wasDone = exercise.status === "done";

  // Check off: create a Workout auto-logged at the planned loads.
  if (status === "done" && !wasDone) {
    const reps = parseTargetReps(exercise.reps);
    const result = await prisma.$transaction(async (tx) => {
      const workout = await tx.workout.create({
        data: {
          userId,
          name: exercise.planDay.name ?? exercise.planDay.focus ?? "Workout",
          notes: `Auto-logged from ${exercise.planDay.plan.title ?? "AI plan"}.`,
          sets: {
            create: Array.from({ length: exercise.sets }, (_, i) => ({
              exercise: exercise.name,
              muscleGroup: exercise.muscleGroup ?? "Unknown",
              setNumber: i + 1,
              reps,
              weightKg: exercise.weightKg ?? null,
              rpe: exercise.rpe ?? null,
            })),
          },
        },
      });
      await tx.planExercise.update({
        where: { id: exerciseId },
        data: { status: "done", workoutId: workout.id, completedAt: new Date() },
      });
      return workout;
    });
    return Response.json({ ok: true, workoutId: result.id });
  }

  // Undo: delete the auto-logged workout.
  if (status === "pending" && wasDone) {
    await prisma.$transaction(async (tx) => {
      if (exercise.workoutId) {
        await tx.workout.delete({ where: { id: exercise.workoutId } }).catch(() => {});
      }
      await tx.planExercise.update({
        where: { id: exerciseId },
        data: { status: "pending", feeling: null, workoutId: null, completedAt: null },
      });
    });
    return Response.json({ ok: true });
  }

  // Feeling rating (with or without done status).
  if (feeling) {
    await prisma.planExercise.update({
      where: { id: exerciseId },
      data: { feeling },
    });
    return Response.json({ ok: true });
  }

  return Response.json({ ok: true });
}
