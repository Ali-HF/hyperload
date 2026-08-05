import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { recoverySchema } from "@/lib/validators";
import { fromDateInputValue, jsonError } from "@/lib/utils";

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return jsonError("Unauthorized", 401);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError("Invalid JSON body", 400);
  }
  const parsed = recoverySchema.safeParse(body);
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? "Invalid input", 400);

  const d = parsed.data;
  const log = await prisma.recoveryLog.create({
    data: {
      userId: session.user.id,
      date: d.date ? fromDateInputValue(d.date) : new Date(),
      dietAdherence: d.dietAdherence ?? null,
      hunger: d.hunger ?? null,
      energy: d.energy ?? null,
      digestion: d.digestion ?? null,
      soreness: d.soreness ?? null,
      jointNiggles: d.jointNiggles ?? null,
      fatigue: d.fatigue ?? null,
      notes: d.notes || null,
    },
  });
  return Response.json({ log }, { status: 201 });
}

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return jsonError("Unauthorized", 401);

  const limit = Math.min(Number(new URL(req.url).searchParams.get("limit") ?? 30), 120);
  const logs = await prisma.recoveryLog.findMany({
    where: { userId: session.user.id },
    orderBy: { date: "desc" },
    take: limit,
  });
  return Response.json({ logs });
}
