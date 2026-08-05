import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { measurementSchema } from "@/lib/validators";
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
  const parsed = measurementSchema.safeParse(body);
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? "Invalid input", 400);

  const d = parsed.data;
  const log = await prisma.measurementLog.create({
    data: {
      userId: session.user.id,
      date: d.date ? fromDateInputValue(d.date) : new Date(),
      waistCm: d.waistCm ?? null,
      chestCm: d.chestCm ?? null,
      armCm: d.armCm ?? null,
      thighCm: d.thighCm ?? null,
      bodyFatPct: d.bodyFatPct ?? null,
      method: d.method || null,
    },
  });
  return Response.json({ log }, { status: 201 });
}

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return jsonError("Unauthorized", 401);

  const limit = Math.min(Number(new URL(req.url).searchParams.get("limit") ?? 60), 365);
  const logs = await prisma.measurementLog.findMany({
    where: { userId: session.user.id },
    orderBy: { date: "asc" },
    take: limit,
  });
  return Response.json({ logs });
}
