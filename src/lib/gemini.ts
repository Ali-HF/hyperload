// ------------------------------------------------------------------
// Gemini API client (server-side only).
// The API key lives in the environment and is never exposed to the
// browser — all AI calls are proxied through Next.js route handlers.
// ------------------------------------------------------------------

const API_KEY = process.env.GEMINI_API_KEY ?? "";
const MODEL = process.env.GEMINI_MODEL ?? "gemini-2.5-flash";

export function geminiConfigured(): boolean {
  return API_KEY.length > 0;
}

export class GeminiError extends Error {
  status: number;
  constructor(message: string, status = 502) {
    super(message);
    this.status = status;
  }
}

interface GenerateOptions {
  system?: string;
  temperature?: number;
  maxOutputTokens?: number;
  json?: boolean;
}

/**
 * Generate text content from Gemini.
 * Returns the concatenated text of all content parts.
 */
export async function generateContent(prompt: string, options: GenerateOptions = {}): Promise<string> {
  if (!geminiConfigured()) {
    throw new GeminiError(
      "The Gemini API key is not configured. Add GEMINI_API_KEY to your .env file to enable the AI coach.",
      503,
    );
  }

  const { system, temperature = 0.7, maxOutputTokens = 4096, json = false } = options;

  const body: Record<string, unknown> = {
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    generationConfig: {
      temperature,
      maxOutputTokens,
      ...(json ? { responseMimeType: "application/json" } : {}),
    },
  };
  if (system) body.systemInstruction = { parts: [{ text: system }] };

  let res: Response;
  try {
    res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(MODEL)}:generateContent`,
      {
        method: "POST",
        // Header-based auth keeps the key out of URLs and proxy logs.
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
    const message = safeExtractApiError(text) || `Gemini API error (${res.status})`;
    throw new GeminiError(message, res.status >= 500 ? 502 : 400);
  }

  const data = (await res.json()) as GeminiResponse;
  const parts = data.candidates?.[0]?.content?.parts ?? [];
  return parts.map((p) => p.text ?? "").join("").trim();
}

function safeExtractApiError(text: string): string | null {
  try {
    const parsed = JSON.parse(text) as {
      error?: { message?: string; status?: string };
    };
    const message = parsed.error?.message;
    if (!message) return null;
    // Avoid echoing the API key if the upstream error contains it.
    return message.replace(API_KEY, "[redacted]").slice(0, 300);
  } catch {
    return null;
  }
}

// --- Typed helpers ---------------------------------------------------

export async function generateJson<T>(prompt: string, options: GenerateOptions = {}): Promise<T> {
  const text = await generateContent(prompt, { ...options, json: true });
  // Strip markdown code fences if the model wraps the JSON.
  const cleaned = text.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "").trim();
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    throw new GeminiError("The model returned invalid JSON. Please try again.", 502);
  }
}

interface GeminiResponse {
  candidates?: Array<{
    content?: { parts?: Array<{ text?: string }> };
  }>;
}
