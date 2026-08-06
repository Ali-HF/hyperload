// ------------------------------------------------------------------
// Agent brain: a Gemini function-calling loop. The model sees the
// user's live data and a page context, decides which tools to call,
// and the route executes them. Loops until the model responds with
// text (bounded), with a confirmation gate for destructive tools.
// ------------------------------------------------------------------

import { GeminiError, geminiConfigured } from "@/lib/gemini";
import { COACH_PERSONA } from "@/lib/ai-prompts";
import { buildAgentContext, PAGE_INFO } from "@/lib/agent/context";
import { executeAgentTool, getAgentTool, toolDeclarations, type AgentAction } from "@/lib/agent/tools";

const MODEL = process.env.GEMINI_MODEL ?? "gemini-2.5-flash";
const API_KEY = process.env.GEMINI_API_KEY ?? "";
const MAX_ROUNDS = 8;

export interface AgentMessage {
  role: "user" | "assistant";
  content: string;
}

export interface AgentResult {
  reply?: string;
  actions: AgentAction[];
  needsConfirmation?: boolean;
  toolName?: string;
  toolDescription?: string;
  args?: Record<string, unknown>;
}

interface FunctionCallPart {
  functionCall?: { name: string; args?: Record<string, unknown> };
  text?: string;
}

function buildSystemPrompt(page: string, context: string): string {
  const info = PAGE_INFO[page] ?? PAGE_INFO.dashboard;
  return `${COACH_PERSONA}

You are also the athlete's hands: you can change their data for them through tools, and the change shows up everywhere in the app immediately.

PAGE THE ATHLETE IS LOOKING AT
${info.label}
${info.hint}

HOW TO BEHAVE
- When the athlete asks you to change, log, add, or remove something, CALL THE MATCHING TOOL with precise values instead of just advising.
- Prefer acting. Only ask clarifying questions when the request is genuinely ambiguous — otherwise make a sensible choice from their profile and say what you assumed.
- After executing tools, reply with a tight summary (2-4 short bullets or one short paragraph) of what you changed and why. Do not describe the tools themselves.
- For a pure question with no action needed, answer directly from the live data below. Never invent numbers that contradict it.
- Keep replies concise. Use markdown sparingly (bold, short bullets). No emojis, no motivational filler.

--- ATHLETE'S LIVE DATA ---
${context}
--- END DATA ---`;
}

async function callGemini(contents: unknown[], system: string): Promise<{ parts: FunctionCallPart[] }> {
  const body: Record<string, unknown> = {
    contents,
    systemInstruction: { parts: [{ text: system }] },
    tools: [{ functionDeclarations: toolDeclarations() }],
    generationConfig: { temperature: 0.3, maxOutputTokens: 2048 },
  };

  let res: Response;
  try {
    res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(MODEL)}:generateContent`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": API_KEY },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(90_000),
      },
    );
  } catch {
    throw new GeminiError("Could not reach the Gemini API. Check your network connection.", 502);
  }

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    let message = `Gemini API error (${res.status})`;
    try {
      const parsed = JSON.parse(text) as { error?: { message?: string } };
      if (parsed.error?.message) message = parsed.error.message.replace(API_KEY, "[redacted]").slice(0, 300);
    } catch {
      // keep generic message
    }
    throw new GeminiError(message, res.status >= 500 ? 502 : 400);
  }

  const data = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: FunctionCallPart[] } }>;
  };
  return { parts: data.candidates?.[0]?.content?.parts ?? [] };
}

function historyToParts(history: AgentMessage[]): unknown[] {
  // Cap and normalize: only user/assistant, alternating, starting with user.
  const trimmed = history.slice(-12);
  const parts: unknown[] = [];
  for (const m of trimmed) {
    const role = m.role === "assistant" ? "model" : "user";
    parts.push({ role, parts: [{ text: m.content }] });
  }
  return parts;
}

function extractText(parts: FunctionCallPart[]): string {
  return parts
    .filter((p): p is FunctionCallPart & { text: string } => typeof p.text === "string")
    .map((p) => p.text ?? "")
    .join("")
    .trim();
}

export async function agentChat(
  userId: string,
  page: string,
  message: string,
  history: AgentMessage[],
  confirmed: boolean,
): Promise<AgentResult> {
  if (!geminiConfigured()) {
    throw new GeminiError("The Gemini API key is not configured, so the coach cannot act right now.", 503);
  }

  const context = await buildAgentContext(userId);
  const system = buildSystemPrompt(page, context);

  let contents: unknown[] = [...historyToParts(history), { role: "user", parts: [{ text: message }] }];
  const actions: AgentAction[] = [];

  for (let round = 0; round < MAX_ROUNDS; round++) {
    const { parts } = await callGemini(contents, system);
    const calls = parts.filter((p): p is FunctionCallPart & { functionCall: NonNullable<FunctionCallPart["functionCall"]> } =>
      Boolean(p.functionCall),
    );

    if (calls.length === 0) {
      const text = extractText(parts);
      if (text) return { reply: text, actions };
      // Empty response — nudge once.
      contents = [...contents, { role: "user", parts: [{ text: "Please respond with your answer now." }] }];
      continue;
    }

    // Confirmation gate: if ANY requested tool is destructive and the user
    // hasn't confirmed, stop and ask. Checks every call, not just the first
    // (Gemini can emit parallel function calls in a single response).
    if (!confirmed) {
      const gate = calls.find((c) => getAgentTool(c.functionCall.name)?.needsConfirm);
      if (gate) {
        const destructive = getAgentTool(gate.functionCall.name);
        return {
          needsConfirmation: true,
          toolName: gate.functionCall.name,
          toolDescription:
            gate.functionCall.name === "regenerate_split"
              ? "Rebuild your active training split from scratch"
              : destructive?.name === "remove_plan_exercise"
                ? "Remove an exercise from your active split"
                : (destructive?.description ?? "Make a change"),
          args: gate.functionCall.args ?? {},
          actions: [],
        };
      }
    }

    // Execute every requested tool, then reply with ONE user message holding
    // all function responses (Gemini expects alternating roles).
    const responseParts: unknown[] = [];
    for (const call of calls) {
      const result = await executeAgentTool(userId, call.functionCall.name, call.functionCall.args);
      actions.push(...result.actions);
      responseParts.push({
        functionResponse: { name: call.functionCall.name, response: { result: result.summary } },
      });
    }

    contents = [
      ...contents,
      { role: "model", parts: calls.map((c) => ({ functionCall: c.functionCall })) },
      { role: "user", parts: responseParts },
    ];
  }

  // Bounded loop reached — force a final summary.
  const final = await callGemini(
    [...contents, { role: "user", parts: [{ text: "Wrap up: summarise concisely what you just changed." }] }],
    system,
  );
  const text = extractText(final.parts);
  return { reply: text || "Done.", actions };
}
