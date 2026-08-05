import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generateJson, GeminiError, geminiConfigured } from "@/lib/gemini";
import { alternativesPrompt } from "@/lib/ai-prompts";
import { z } from "zod";
import { jsonError } from "@/lib/utils";

const schema = z.object({
  exercise: z.string().min(1).max(80),
  equipment: z.string().max(300).optional().default(""),
});

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return jsonError("Unauthorized", 401);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError("Invalid JSON body", 400);
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) return jsonError("Invalid input", 400);

  const { exercise, equipment } = parsed.data;

  // Local, deterministic fallback: same muscle group + category, different equipment.
  const fallback = async () => {
    const ex = await prisma.exercise.findUnique({ where: { name: exercise } });
    if (!ex) return [] as { name: string; equipment: string; reason: string }[];
    const siblings = await prisma.exercise.findMany({
      where: {
        muscleGroup: ex.muscleGroup,
        category: ex.category,
        name: { not: exercise },
        equipment: { not: ex.equipment },
      },
      take: 4,
    });
    return siblings.map((s) => ({
      name: s.name,
      equipment: s.equipment,
      reason: `Same ${s.muscleGroup} pattern with different equipment (${s.equipment}).`,
    }));
  };

  if (!geminiConfigured()) {
    return Response.json({ source: "catalogue", alternatives: await fallback() });
  }

  try {
    const { system, user } = alternativesPrompt(exercise, equipment);
    const data = await generateJson<{ alternatives: Array<{ name: string; equipment: string; muscleGroup: string; category: string; reason: string }> }>(user, {
      system,
      temperature: 0.4,
      maxOutputTokens: 1024,
    });
    const alternatives = Array.isArray(data.alternatives) ? data.alternatives.slice(0, 4) : [];
    if (alternatives.length === 0) throw new GeminiError("empty");
    return Response.json({ source: "gemini", alternatives });
  } catch {
    const alternatives = await fallback();
    return Response.json({ source: "catalogue", alternatives });
  }
}
