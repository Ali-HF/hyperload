"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import ReactMarkdown from "react-markdown";
import { Bot, Check, Loader2, Mic, Send, Sparkles, Volume2, VolumeX, X } from "lucide-react";
import { cn } from "@/lib/utils";

interface AgentAction {
  label: string;
  detail: string;
}

interface PendingAction {
  toolName: string;
  description: string;
  args: Record<string, unknown>;
}

interface UiMsg {
  id: number;
  role: "user" | "coach" | "confirm";
  text?: string;
  actions?: AgentAction[];
  pending?: PendingAction;
  error?: boolean;
  retryText?: string;
}

const SUGGESTIONS = [
  "Log today's workout",
  "Rebuild my split for 3 days a week",
  "Raise my protein target to 150g",
];

let msgId = 0;
const nextId = () => ++msgId;

function pageFromPath(pathname: string): string {
  const slug = pathname.split("/")[1] ?? "";
  return ["dashboard", "today", "training", "nutrition", "recovery", "body", "lifestyle", "coach", "settings"].includes(slug)
    ? slug
    : "dashboard";
}

// --- voice helpers ---------------------------------------------------

interface SpeechResult {
  0: { transcript: string };
  isFinal: boolean;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((event: { resultIndex: number; results: ArrayLike<SpeechResult> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
}

function speechSupported(): boolean {
  if (typeof window === "undefined") return false;
  const w = window as unknown as Record<string, unknown>;
  return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
}

function createRecognition(): SpeechRecognitionLike | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as Record<string, unknown>;
  const Ctor = (w.SpeechRecognition ?? w.webkitSpeechRecognition) as (new () => SpeechRecognitionLike) | undefined;
  return Ctor ? new Ctor() : null;
}

/** Strip markdown so the spoken reply is clean prose. */
function cleanForSpeech(text: string): string {
  return text
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1") // links → their text
    .replace(/[#>*_~`]/g, "") // markdown punctuation
    .replace(/^\s*[-•]\s*/gm, "") // bullets
    .replace(/\s+/g, " ")
    .trim();
}

/** Read at most the first couple of sentences of a reply out loud. */
function speakable(text: string): string {
  const cleaned = cleanForSpeech(text);
  if (cleaned.length <= 400) return cleaned;
  const cut = cleaned.slice(0, 400);
  const lastSentence = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("! "), cut.lastIndexOf("? "));
  return lastSentence > 60 ? cut.slice(0, lastSentence + 1) : cut;
}

export function AgentWidget() {
  const pathname = usePathname();
  const router = useRouter();
  const page = pageFromPath(pathname);

  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<UiMsg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [hasOpened, setHasOpened] = useState(false);
  const [listening, setListening] = useState(false);
  const [voiceSupported, setVoiceSupported] = useState(false);
  const [voiceOn, setVoiceOn] = useState(true);
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);

  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const voiceOnRef = useRef(true);
  const noticeTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, busy, open]);

  // Feature detection + persisted voice-reply preference.
  useEffect(() => {
    setVoiceSupported(speechSupported());
    try {
      if (localStorage.getItem("hl-voice") === "0") setVoiceOn(false);
    } catch {
      /* private mode — keep default */
    }
  }, []);

  useEffect(() => {
    voiceOnRef.current = voiceOn;
    try {
      localStorage.setItem("hl-voice", voiceOn ? "1" : "0");
    } catch {
      /* ignore */
    }
  }, [voiceOn]);

  // Cleanup: stop mic, speech and notices when the chat closes or the app unmounts.
  useEffect(() => {
    if (!open) stopListening(true);
    return () => {
      recognitionRef.current?.abort();
      if (noticeTimeout.current) clearTimeout(noticeTimeout.current);
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          /* ignore */
        }
      }
    };
  }, [open]);

  useEffect(() => {
    if (open && !hasOpened) {
      setHasOpened(true);
      setMessages([
        {
          id: nextId(),
          role: "coach",
          text:
            "I'm your coach, and I can **change things for you** — not just talk. Tell me what to log, tweak, or rebuild and I'll do it across the app: your split, weights, targets, workouts, measurements.\n\nTry one of these:",
        },
      ]);
    }
  }, [open, hasOpened]);

  function showNotice(text: string) {
    setVoiceNotice(text);
    if (noticeTimeout.current) clearTimeout(noticeTimeout.current);
    noticeTimeout.current = setTimeout(() => setVoiceNotice(null), 4000);
  }

  function speak(text: string) {
    if (!voiceOnRef.current || typeof window === "undefined" || !("speechSynthesis" in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(speakable(text));
      utterance.rate = 1.05;
      window.speechSynthesis.speak(utterance);
    } catch {
      /* TTS unavailable — the chat still works */
    }
  }

  function startListening() {
    if (busy || !voiceSupported) return;
    const rec = createRecognition();
    if (!rec) return;
    recognitionRef.current?.abort();
    recognitionRef.current = rec;

    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        /* ignore */
      }
    }

    setListening(true);
    setInput("");
    let finalText = "";
    rec.lang = navigator.language || "en-US";
    rec.continuous = false;
    rec.interimResults = true;

    rec.onresult = (e) => {
      // event.results is CUMULATIVE — only process results that changed since
      // the last event, otherwise final text gets appended on every event.
      let interim = "";
      for (let i = e.resultIndex ?? 0; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) finalText += r[0].transcript;
        else interim += r[0].transcript;
      }
      setInput(finalText + interim);
    };
    rec.onerror = (e) => {
      if (e.error === "no-speech" || e.error === "aborted") return;
      if (e.error === "not-allowed") showNotice("Microphone blocked — allow mic access for this site.");
      else showNotice("Voice isn't available right now.");
    };
    rec.onend = () => {
      setListening(false);
      const text = finalText.trim();
      if (text) void send(text);
    };

    try {
      rec.start();
    } catch {
      setListening(false);
    }
  }

  function stopListening(silent = false) {
    const rec = recognitionRef.current;
    recognitionRef.current = null;
    if (rec) {
      try {
        if (silent) {
          rec.onend = null;
          rec.abort();
        } else {
          rec.stop();
        }
      } catch {
        /* ignore */
      }
    }
    setListening(false);
  }

  async function send(text: string, confirmed = false, echoUser = true) {
    const message = text.trim();
    if (!message || busy) return;

    if (echoUser) setMessages((m) => [...m, { id: nextId(), role: "user", text: message }]);
    setInput("");
    setBusy(true);

    try {
      const history = messages
        .filter((m) => m.role === "user" || m.role === "coach")
        .slice(-12)
        .map((m) => ({ role: m.role === "user" ? "user" : "assistant", content: m.text ?? "" }));

      const res = await fetch("/api/agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ page, message, history, confirmed }),
      });
      const data = await res.json().catch(() => null);

      if (!res.ok) {
        throw new Error(data?.error ?? "Request failed");
      }

      if (data.needsConfirmation) {
        const description = data.toolDescription ?? "Make a change";
        speak(`${description}?`);
        setMessages((m) => [
          ...m,
          {
            id: nextId(),
            role: "confirm",
            text: message,
            retryText: message,
            pending: {
              toolName: data.toolName,
              description,
              args: data.args ?? {},
            },
          },
        ]);
        return;
      }

      const reply = data.reply ?? "Done.";
      setMessages((m) => [...m, { id: nextId(), role: "coach", text: reply, actions: data.actions ?? [] }]);
      speak(reply);

      if (data.actions?.length) {
        // Data changed somewhere in the app — re-fetch the current page.
        setTimeout(() => router.refresh(), 400);
      }
    } catch (err) {
      setMessages((m) => [
        ...m,
        {
          id: nextId(),
          role: "coach",
          text: err instanceof Error ? err.message : "Something went wrong. Try again.",
          error: true,
          retryText: message,
        },
      ]);
    } finally {
      setBusy(false);
    }
  }

  function confirmAction(m: UiMsg) {
    if (!m.pending || !m.retryText) return;
    const text = m.retryText;
    // Replace the confirm bubble with a note, then re-send with confirmation
    // (without echoing a second copy of the user's message).
    setMessages((cur) =>
      cur.map((x) =>
        x.id === m.id
          ? { id: x.id, role: "coach", text: `Confirmed — ${m.pending?.description.toLowerCase()}`, actions: [] }
          : x,
      ),
    );
    void send(text, true, false);
  }

  function dismissConfirm(m: UiMsg) {
    setMessages((cur) =>
      cur.map((x) => (x.id === m.id ? { ...x, role: "coach", text: "Cancelled.", actions: [] } : x)),
    );
  }

  return (
    <>
      {/* Floating action button */}
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-label={open ? "Close AI coach" : "Open AI coach"}
        aria-expanded={open}
        className={cn(
          "press-3d fixed z-50 flex size-12 items-center justify-center rounded-full bg-stone-900 text-teal-400 transition-all hover:bg-stone-800 [--press-color:rgba(208,166,46,0.95)]",
          "bottom-24 right-4 lg:bottom-6 lg:right-6",
          open && "rotate-0",
        )}
      >
        {open ? <X className="size-5" /> : <Bot className="size-5" />}
      </button>

      {/* Chat panel */}
      {open && (
        <div
          role="dialog"
          aria-label="AI coach chat"
          className={cn(
            "fixed z-50 flex flex-col overflow-hidden border border-stone-200 bg-white shadow-xl",
            "inset-x-0 bottom-0 h-[82dvh] rounded-t-2xl",
            "lg:inset-x-auto lg:bottom-24 lg:right-6 lg:h-[560px] lg:w-[380px] lg:rounded-2xl",
          )}
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-stone-200 bg-white px-4 py-3">
            <div className="flex items-center gap-2.5">
              <span className="flex size-8 items-center justify-center rounded-lg border-2 border-stone-900 bg-gradient-to-br from-teal-100 to-teal-300 text-stone-900 shadow-[2px_2px_0_rgba(18,16,6,0.6)]">
                <Sparkles className="size-4" />
              </span>
              <div>
                <p className="text-sm font-semibold text-stone-900">Coach</p>
                <p className="text-[11px] text-stone-500">I can change things in the app for you</p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setVoiceOn(!voiceOn)}
                aria-label={voiceOn ? "Turn off voice replies" : "Turn on voice replies"}
                aria-pressed={voiceOn}
                title={voiceOn ? "Voice replies on" : "Voice replies off"}
                className={cn(
                  "flex size-8 items-center justify-center rounded-lg transition-colors",
                  voiceOn
                    ? "text-teal-700 hover:bg-teal-50"
                    : "text-stone-400 hover:bg-stone-100 hover:text-stone-600",
                )}
              >
                {voiceOn ? <Volume2 className="size-4" /> : <VolumeX className="size-4" />}
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close chat"
                className="rounded-lg p-1.5 text-stone-400 transition-colors hover:bg-stone-100 hover:text-stone-700"
              >
                <X className="size-4" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
            {messages.map((m) => (
              <div key={m.id} className={cn("flex flex-col", m.role === "user" && "items-end")}>
                {m.role === "user" && (
                  <div className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-sm bg-teal-700 px-3.5 py-2.5 text-sm text-white">
                    {m.text}
                  </div>
                )}

                {m.role === "coach" && (
                  <div
                    className={cn(
                      "max-w-[92%] rounded-2xl rounded-tl-sm border px-3.5 py-2.5 text-sm",
                      m.error
                        ? "border-red-200 bg-red-50 text-red-800"
                        : "border-stone-200 bg-stone-50 text-stone-800",
                    )}
                  >
                    <div className="[&_p]:my-1 [&_p:first-child]:mt-0 [&_p:last-child]:mb-0 [&_ul]:list-disc [&_ul]:pl-4 [&_ol]:list-decimal [&_ol]:pl-4 [&_strong]:font-semibold [&_h1]:text-sm [&_h1]:font-semibold [&_h2]:text-sm [&_h2]:font-semibold">
                      <ReactMarkdown>{m.text ?? ""}</ReactMarkdown>
                    </div>

                    {!!m.actions?.length && (
                      <div className="mt-2 flex flex-col gap-1.5">
                        {m.actions.map((a, i) => (
                          <div
                            key={i}
                            className="flex items-start gap-2 rounded-lg border border-teal-100 bg-teal-50 px-2.5 py-1.5 text-xs text-teal-900"
                          >
                            <Check className="mt-0.5 size-3.5 shrink-0 text-teal-700" />
                            <span>
                              <span className="font-medium">{a.label}:</span> {a.detail}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {m.role === "confirm" && m.pending && (
                  <div className="max-w-[92%] rounded-2xl rounded-tl-sm border border-amber-200 bg-amber-50 px-3.5 py-3 text-sm text-stone-800">
                    <p className="font-medium text-amber-900">{m.pending.description}?</p>
                    <p className="mt-1 text-xs text-stone-600">This changes your saved data.</p>
                    <div className="mt-2.5 flex gap-2">
                      <button
                        type="button"
                        onClick={() => confirmAction(m)}
                        className="rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-teal-800"
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => dismissConfirm(m)}
                        className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-stone-600 transition-colors hover:bg-stone-100"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}

            {busy && (
              <div className="flex items-center gap-2 rounded-2xl rounded-tl-sm border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-sm text-stone-500">
                <Loader2 className="size-3.5 animate-spin" />
                Thinking…
              </div>
            )}

            {messages.length === 0 && !busy && (
              <p className="pt-8 text-center text-sm text-stone-400">
                Ask me to log, tweak, or rebuild something.
              </p>
            )}
          </div>

          {/* Suggestions (only on the first welcome) */}
          {hasOpened && messages.length <= 1 && !busy && (
            <div className="flex gap-2 overflow-x-auto px-4 pb-2">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => void send(s)}
                  className="shrink-0 rounded-full border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-600 transition-colors hover:border-teal-600 hover:text-teal-900"
                >
                  {s}
                </button>
              ))}
            </div>
          )}

          {/* Voice notice */}
          {voiceNotice && (
            <p className="px-4 pb-1.5 text-xs text-stone-500">{voiceNotice}</p>
          )}

          {/* Input */}
          <div className="border-t border-stone-200 p-3">
            <div className="flex items-center gap-2">
              <input
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    void send(input);
                  }
                }}
                placeholder={listening ? "Listening…" : "Tell me what to change…"}
                aria-label="Message the coach"
                disabled={busy}
                className="min-w-0 flex-1 rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-100 disabled:opacity-60"
              />
              <button
                type="button"
                onClick={() => (listening ? stopListening() : startListening())}
                disabled={busy || !voiceSupported}
                aria-label={listening ? "Stop listening" : "Talk to the coach"}
                aria-pressed={listening}
                title={
                  voiceSupported
                    ? listening
                      ? "Stop and send"
                      : "Talk to the coach"
                    : "Voice isn't supported in this browser — try Chrome"
                }
                className={cn(
                  "flex size-10 shrink-0 items-center justify-center rounded-xl border transition-colors disabled:opacity-40",
                  listening
                    ? "animate-pulse border-red-300 bg-red-50 text-red-600"
                    : "border-stone-300 bg-white text-stone-500 hover:border-teal-400 hover:text-teal-700",
                )}
              >
                <Mic className="size-4" />
              </button>
              <button
                type="button"
                onClick={() => void send(input)}
                disabled={busy || !input.trim()}
                aria-label="Send"
                className="press-3d flex size-10 shrink-0 items-center justify-center rounded-xl bg-teal-700 text-white transition-colors hover:bg-teal-800 disabled:opacity-40 [--press-color:rgba(11,10,4,0.95)]"
              >
                <Send className="size-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
