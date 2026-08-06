"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import ReactMarkdown from "react-markdown";
import { Bot, Check, Loader2, Send, Sparkles, X } from "lucide-react";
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

export function AgentWidget() {
  const pathname = usePathname();
  const router = useRouter();
  const page = pageFromPath(pathname);

  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<UiMsg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [hasOpened, setHasOpened] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, busy, open]);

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
        setMessages((m) => [
          ...m,
          {
            id: nextId(),
            role: "confirm",
            text: message,
            retryText: message,
            pending: {
              toolName: data.toolName,
              description: data.toolDescription ?? "Make a change",
              args: data.args ?? {},
            },
          },
        ]);
        return;
      }

      setMessages((m) => [
        ...m,
        { id: nextId(), role: "coach", text: data.reply ?? "Done.", actions: data.actions ?? [] },
      ]);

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
          "fixed z-50 flex size-12 items-center justify-center rounded-full bg-teal-700 text-white shadow-lg transition-all hover:bg-teal-800 active:scale-95",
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
              <span className="flex size-8 items-center justify-center rounded-lg bg-teal-700 text-white">
                <Sparkles className="size-4" />
              </span>
              <div>
                <p className="text-sm font-semibold text-stone-900">Coach</p>
                <p className="text-[11px] text-stone-500">I can change things in the app for you</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close chat"
              className="rounded-lg p-1.5 text-stone-400 transition-colors hover:bg-stone-100 hover:text-stone-700"
            >
              <X className="size-4" />
            </button>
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
                  className="shrink-0 rounded-full border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-600 transition-colors hover:border-teal-300 hover:text-teal-800"
                >
                  {s}
                </button>
              ))}
            </div>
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
                placeholder="Tell me what to change…"
                aria-label="Message the coach"
                disabled={busy}
                className="min-w-0 flex-1 rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-100 disabled:opacity-60"
              />
              <button
                type="button"
                onClick={() => void send(input)}
                disabled={busy || !input.trim()}
                aria-label="Send"
                className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-teal-700 text-white transition-colors hover:bg-teal-800 disabled:opacity-40"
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
