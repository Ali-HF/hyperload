import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { deleteFile } from "@/lib/storage";
import { jsonError } from "@/lib/utils";

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return jsonError("Unauthorized", 401);

  const type = new URL(req.url).searchParams.get("type") ?? undefined;
  const limit = Math.min(Number(new URL(req.url).searchParams.get("limit") ?? 40), 100);

  const media = await prisma.media.findMany({
    where: { userId: session.user.id, ...(type ? { type } : {}) },
    orderBy: { date: "desc" },
    take: limit,
  });
  return Response.json({ media });
}

export async function DELETE(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return jsonError("Unauthorized", 401);

  const id = new URL(req.url).searchParams.get("id");
  if (!id) return jsonError("Missing media id", 400);

  const item = await prisma.media.findFirst({ where: { id, userId: session.user.id } });
  if (!item) return jsonError("Media not found", 404);

  await prisma.media.delete({ where: { id } });
  await deleteFile(item.key);
  return Response.json({ ok: true });
}
