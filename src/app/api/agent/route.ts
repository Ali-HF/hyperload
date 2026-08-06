import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { agentChat, type AgentMessage } from "@/lib/agent/chat";
import { jsonError } from "@/lib/utils";
import { rateLimit } from "@/lib/rate-limit";
import { z } from "zod";

const PAGE_IDS = [
  "dashboard",
  "today",
  "training",
  "nutrition",
  "recovery",
  "body",
  "lifestyle",
  "coach",
  "settings",
] as const;

const requestSchema = z.object({
  page: z.enum(PAGE_IDS).default("dashboard"),
  message: z.string().min(1).max(2000),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().max(4000),
      }),
    )
    .max(20)
    .default([]),
  confirmed: z.boolean().optional().default(false),
});

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return jsonError("Unauthorized", 401);
  const userId = session.user.id;

  if (!rateLimit(`agent:${userId}`, 60, 10 * 60 * 1000)) {
    return jsonError("You've been chatting a lot — take a short breather and try again in a minute.", 429);
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError("Invalid JSON body", 400);
  }
  const parsed = requestSchema.safeParse(body);
  if (!parsed.success) return jsonError("Invalid input", 400);
  const { page, message, history, confirmed } = parsed.data;

  try {
    const result = await agentChat(userId, page, message, history as AgentMessage[], confirmed);
    return Response.json(result);
  } catch (err) {
    const status = err instanceof Error && "status" in err && typeof (err as { status: unknown }).status === "number"
      ? (err as { status: number }).status
      : 502;
    return jsonError(err instanceof Error ? err.message : "The coach hit an error. Try again.", status);
  }
}
