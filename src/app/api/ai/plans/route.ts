import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { jsonError } from "@/lib/utils";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return jsonError("Unauthorized", 401);

  const plans = await prisma.aIPlan.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: "desc" },
    take: 20,
  });
  return Response.json({ plans });
}

export async function DELETE(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return jsonError("Unauthorized", 401);

  const id = new URL(req.url).searchParams.get("id");
  if (!id) return jsonError("Missing plan id", 400);

  const plan = await prisma.aIPlan.findFirst({
    where: { id, userId: session.user.id },
  });
  if (!plan) return jsonError("Plan not found", 404);

  await prisma.aIPlan.delete({ where: { id } });
  return Response.json({ ok: true });
}
