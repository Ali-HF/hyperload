import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { generateAndPersistSplit } from "@/lib/split-generator";
import { type SplitIntake } from "@/lib/ai-prompts";
import { splitIntakeSchema } from "@/lib/validators";
import { jsonError } from "@/lib/utils";
import { rateLimit } from "@/lib/rate-limit";

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return jsonError("Unauthorized", 401);
  const userId = session.user.id;

  if (!rateLimit(`ai:${userId}`, 10, 60 * 60 * 1000)) {
    return jsonError("You've reached the AI generation limit for this hour. Please try again later.", 429);
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError("Invalid JSON body", 400);
  }
  const parsed = splitIntakeSchema.safeParse(body);
  if (!parsed.success) return jsonError("Invalid input", 400);
  const intake = parsed.data as SplitIntake;

  const { plan, source, saved } = await generateAndPersistSplit(userId, intake);

  return Response.json({ id: saved.id, title: saved.title, source, plan }, { status: 201 });
}
