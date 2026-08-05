import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { profileSchema } from "@/lib/validators";
import { jsonError } from "@/lib/utils";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return jsonError("Unauthorized", 401);

  const user = await prisma.user.findUnique({ where: { id: session.user.id } });
  if (!user) return jsonError("User not found", 404);

  return Response.json({
    user: {
      email: user.email,
      name: user.name,
      age: user.age,
      sex: user.sex,
      heightCm: user.heightCm,
      trainingYears: user.trainingYears,
      goals: user.goals,
      preferredSplit: user.preferredSplit,
      gymEquipment: user.gymEquipment,
      dailyCalorieTarget: user.dailyCalorieTarget,
      dailyProteinTarget: user.dailyProteinTarget,
    },
  });
}

export async function PUT(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return jsonError("Unauthorized", 401);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError("Invalid JSON body", 400);
  }
  const parsed = profileSchema.safeParse(body);
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? "Invalid input", 400);

  const d = parsed.data;
  const data: Record<string, unknown> = {};
  if (d.name !== undefined) data.name = d.name || null;
  if (d.age !== undefined) data.age = d.age ?? null;
  if (d.sex !== undefined) data.sex = d.sex ?? null;
  if (d.heightCm !== undefined) data.heightCm = d.heightCm ?? null;
  if (d.trainingYears !== undefined) data.trainingYears = d.trainingYears ?? null;
  if (d.goals !== undefined) data.goals = d.goals || null;
  if (d.preferredSplit !== undefined) data.preferredSplit = d.preferredSplit || null;
  if (d.gymEquipment !== undefined) data.gymEquipment = d.gymEquipment || null;
  if (d.dailyCalorieTarget !== undefined) data.dailyCalorieTarget = d.dailyCalorieTarget ?? null;
  if (d.dailyProteinTarget !== undefined) data.dailyProteinTarget = d.dailyProteinTarget ?? null;

  const user = await prisma.user.update({
    where: { id: session.user.id },
    data,
  });

  return Response.json({ user: { id: user.id, email: user.email } });
}
