import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generateContent, GeminiError, geminiConfigured } from "@/lib/gemini";
import { buildAiContext } from "@/lib/ai-context";
import { splitPrompt, nutritionPrompt, coachPrompt } from "@/lib/ai-prompts";
import { aiPlanSchema } from "@/lib/validators";
import { jsonError } from "@/lib/utils";
import { rateLimit } from "@/lib/rate-limit";

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return jsonError("Unauthorized", 401);
  const userId = session.user.id;

  // Gemini calls cost money — cap each user at 10 generations per hour.
  if (!rateLimit(`ai:${userId}`, 10, 60 * 60 * 1000)) {
    return jsonError("You've reached the AI generation limit for this hour. Please try again later.", 429);
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError("Invalid JSON body", 400);
  }
  const parsed = aiPlanSchema.safeParse(body);
  if (!parsed.success) return jsonError("Invalid input", 400);

  const { kind, prompt: customPrompt } = parsed.data;

  if (!geminiConfigured()) {
    return jsonError(
      "The Gemini API key is not configured. Add GEMINI_API_KEY to your .env file, then restart the dev server to enable the AI coach.",
      503,
    );
  }

  try {
    const ctx = await buildAiContext(userId);

    let system = "";
    let userPrompt = "";
    let title = "";

    if (kind === "split") {
      const p = splitPrompt(ctx);
      system = p.system;
      userPrompt = `${p.user}
1. Recommended weekly split (name it: e.g. Upper/Lower 4-day, PPL 6-day, Full Body 3-day) and why it fits their data.
2. Day-by-day plan — for each session: exercises in order with exact sets × reps, %1RM or RPE/RIR, rest times.
3. An auto-regulation rule (how to add weight week to week, when to deload).
4. Adjustments for their identified plateaus and equipment gaps.`;
      title = "Training Split";
    } else if (kind === "nutrition") {
      const p = nutritionPrompt(ctx);
      system = p.system;
      userPrompt = `${p.user}
1. Daily calorie and protein targets with brief rationale based on their body weight and goal.
2. A day of eating hitting those targets (meals with approximate macros).
3. Weekly strategy: hydration, protein distribution, and how to adjust intake based on the weekly body-weight trend.
4. Any red flags from their recovery/sleep data.`;
      title = "Nutrition Plan";
    } else {
      const q = customPrompt?.trim() || "Give me an overview of my training and one thing to improve this week.";
      const p = coachPrompt(ctx, q);
      system = p.system;
      userPrompt = p.user;
      title = "Coach Answer";
    }

    const content = await generateContent(userPrompt, { system, temperature: 0.6, maxOutputTokens: 4096 });

    const plan = await prisma.aIPlan.create({
      data: { userId, kind, title, content },
    });

    return Response.json({ id: plan.id, kind, title, content });
  } catch (err) {
    if (err instanceof GeminiError) {
      return jsonError(err.message, err.status);
    }
    console.error("AI plan error:", err);
    return jsonError("Something went wrong generating your plan. Please try again.", 500);
  }
}
