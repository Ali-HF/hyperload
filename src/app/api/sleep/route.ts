import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sleepSchema } from "@/lib/validators";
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
  const parsed = sleepSchema.safeParse(body);
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? "Invalid input", 400);

  const log = await prisma.sleepLog.create({
    data: {
      userId: session.user.id,
      date: parsed.data.date ? fromDateInputValue(parsed.data.date) : new Date(),
      hours: parsed.data.hours,
      quality: parsed.data.quality ?? null,
    },
  });
  return Response.json({ log }, { status: 201 });
}

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return jsonError("Unauthorized", 401);

  const limit = Math.min(Number(new URL(req.url).searchParams.get("limit") ?? 30), 120);
  const logs = await prisma.sleepLog.findMany({
    where: { userId: session.user.id },
    orderBy: { date: "desc" },
    take: limit,
  });
  return Response.json({ logs });
}
