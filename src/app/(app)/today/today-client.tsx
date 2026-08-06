"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Check, CircleDashed, Pause, Play, SkipForward, Timer } from "lucide-react";
import { cn } from "@/lib/utils";
import { ExerciseArt } from "@/components/exercise-art";

interface Exercise {
  id: string;
  name: string;
  muscleGroup: string | null;
  sets: number;
  reps: string;
  weightKg: number | null;
  rpe: number | null;
  restSec: number | null;
  status: string;
  feeling: string | null;
}

interface Day {
  id: string;
  dayNumber: number;
  name: string;
  focus: string | null;
  exercises: Exercise[];
}

interface RestTimer {
  exerciseId: string;
  name: string;
  totalSec: number;
  leftSec: number;
  running: boolean;
}

const FEELINGS: { value: string; label: string }[] = [
  { value: "easy", label: "Too easy" },
  { value: "good", label: "Felt good" },
  { value: "tough", label: "Tough" },
  { value: "failed", label: "Failed" },
];

const DEFAULT_REST_SEC = 120;

function formatTime(totalSec: number): string {
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

// Gentle two-tone chime via Web Audio (guarded — never breaks the page).
let audioCtx: AudioContext | null = null;
function chime(freq: number, delaySec = 0) {
  try {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    audioCtx = audioCtx ?? new Ctx();
    const t = audioCtx.currentTime + delaySec;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.06, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.15);
    osc.start(t);
    osc.stop(t + 0.16);
  } catch {
    /* audio unavailable — timer is still visible */
  }
}

export function TodayClient({ plan }: { plan: { id: string; title: string; days: Day[] } | null }) {
  const [days, setDays] = useState<Day[]>(plan?.days ?? []);
  // Open the next day that still has work to do, falling back to day one.
  const [activeDayId, setActiveDayId] = useState<string | null>(() => {
    const next = plan?.days.find((d) => d.exercises.some((e) => e.status !== "done"));
    return next?.id ?? plan?.days[0]?.id ?? null;
  });
  const [busy, setBusy] = useState<string | null>(null);
  const [rest, setRest] = useState<RestTimer | null>(null);
  const [flashDone, setFlashDone] = useState(false);
  const [highlightId, setHighlightId] = useState<string | null>(null);
  const flashTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const highlightTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Re-sync when the server delivers a different plan (e.g. the AI coach
  // changed sets/weights or rebuilt the split) without clobbering the local
  // state while the user is checking exercises off.
  const lastPlanRef = useRef<string>(plan ? JSON.stringify(plan.days) : "");
  useEffect(() => {
    if (!plan) return;
    const serialized = JSON.stringify(plan.days);
    if (serialized !== lastPlanRef.current) {
      lastPlanRef.current = serialized;
      setDays(plan.days);
      setActiveDayId((cur) => (plan.days.some((d) => d.id === cur) ? cur : (plan.days[0]?.id ?? null)));
    }
  }, [plan]);

  const activeDay = useMemo(() => {
    if (days.length === 0) return null;
    return days.find((d) => d.id === activeDayId) ?? days[0];
  }, [days, activeDayId]);

  const dayTotal = activeDay?.exercises.length ?? 0;
  const dayDone = activeDay?.exercises.filter((e) => e.status === "done").length ?? 0;
  const nextIncomplete = days.find((d) => d.exercises.some((e) => e.status !== "done"));
  const allComplete = days.length > 0 && days.every((d) => d.exercises.every((e) => e.status === "done"));

  // Next pending exercise across the whole week, for the "up next" hint.
  const nextExercise = useMemo(() => {
    const ordered = [...days].sort((a, b) => a.dayNumber - b.dayNumber);
    for (const d of ordered) {
      const ex = d.exercises.find((e) => e.status !== "done");
      if (ex) return ex;
    }
    return null;
  }, [days]);

  // Countdown tick.
  useEffect(() => {
    if (!rest?.running) return;
    const t = setInterval(() => {
      setRest((prev) => {
        if (!prev) return prev;
        const next = prev.leftSec - 1;
        if (next <= 0) {
          chime(880);
          chime(1175, 0.18);
          setFlashDone(true);
          setHighlightId(null);
          return null;
        }
        return { ...prev, leftSec: next };
      });
    }, 1000);
    return () => clearInterval(t);
  }, [rest?.running]);

  // "Rest done" flash auto-clears.
  useEffect(() => {
    if (!flashDone) return;
    flashTimeout.current = setTimeout(() => setFlashDone(false), 4000);
    return () => {
      if (flashTimeout.current) clearTimeout(flashTimeout.current);
    };
  }, [flashDone]);

  useEffect(() => {
    return () => {
      if (flashTimeout.current) clearTimeout(flashTimeout.current);
      if (highlightTimeout.current) clearTimeout(highlightTimeout.current);
    };
  }, []);

  function startRest(ex: Exercise) {
    const secs = ex.restSec ?? DEFAULT_REST_SEC;
    if (secs <= 0) return;
    setRest({ exerciseId: ex.id, name: ex.name, totalSec: secs, leftSec: secs, running: true });
  }

  function highlightNext() {
    if (!nextExercise) return;
    setHighlightId(nextExercise.id);
    document.getElementById(`exercise-${nextExercise.id}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
    highlightTimeout.current = setTimeout(() => setHighlightId(null), 3000);
  }

  async function patch(
    id: string,
    payload: { status?: "done" | "pending"; feeling?: string | null },
  ): Promise<boolean> {
    setBusy(id);
    try {
      const res = await fetch("/api/plan/exercise", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ exerciseId: id, ...payload }),
      });
      if (!res.ok) return false;
      setDays((prev) =>
        prev.map((d) => ({
          ...d,
          exercises: d.exercises.map((e) =>
            e.id === id
              ? {
                  ...e,
                  status: payload.status ?? e.status,
                  feeling: payload.feeling !== undefined ? payload.feeling : e.feeling,
                }
              : e,
          ),
        })),
      );
      return true;
    } finally {
      setBusy(null);
    }
  }

  async function toggleDone(ex: Exercise) {
    const ok = await patch(ex.id, { status: ex.status === "done" ? "pending" : "done" });
    if (ok && ex.status !== "done") startRest(ex); // auto-rest after finishing a movement
  }

  if (!plan || days.length === 0) {
    return (
      <div className="rounded-xl border border-stone-200 bg-white p-10 text-center">
        <CircleDashed className="mx-auto size-8 text-stone-300" />
        <h3 className="mt-4 text-base font-semibold text-stone-900">No active split yet</h3>
        <p className="mx-auto mt-1 max-w-sm text-sm leading-6 text-stone-500">
          Ask the AI coach for a training split — answer a few questions and it will build your week, which shows up here to check off as you train.
        </p>
        <Link
          href="/coach"
          className="press-3d mt-5 inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-800 [--press-color:rgba(11,10,4,0.95)]"
        >
          <Play className="size-4" />
          Build my split
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Plan header + progress */}
      <div className="rounded-xl border border-stone-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-teal-700">Active plan</p>
            <h3 className="mt-0.5 text-lg font-semibold text-stone-900">{plan.title}</h3>
          </div>
          <div className="text-right">
            <p className="text-sm font-semibold text-stone-700">
              {dayDone}/{dayTotal} done
            </p>
            <p className="text-xs text-stone-400">{activeDay?.name}</p>
          </div>
        </div>
        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-stone-100">
          <div
            className="h-full rounded-full bg-teal-600 transition-all duration-300"
            style={{ width: dayTotal ? `${(dayDone / dayTotal) * 100}%` : "0%" }}
          />
        </div>
      </div>

      {/* Day selector */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {days.map((d) => {
          const done = d.exercises.every((e) => e.status === "done");
          const isActive = d.id === activeDay?.id;
          return (
            <button
              key={d.id}
              type="button"
              onClick={() => setActiveDayId(d.id)}
              className={cn(
                "press-3d flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold transition-colors",
                isActive
                  ? "border-teal-700 bg-teal-700 text-white [--press-color:rgba(11,10,4,0.95)]"
                  : done
                    ? "border-teal-200 bg-teal-50 text-teal-800 [--press-color:rgba(240,222,144,0.95)]"
                    : "border-stone-200 bg-white text-stone-600 hover:border-stone-300 [--press-color:rgba(215,201,163,0.9)]",
              )}
            >
              {done && <Check className="size-3.5" />}
              {d.name}
              <span className={cn("text-[10px] font-medium", isActive ? "text-teal-100" : "text-stone-400")}>
                {d.exercises.filter((e) => e.status === "done").length}/{d.exercises.length}
              </span>
            </button>
          );
        })}
      </div>

      {/* Exercise list */}
      {activeDay && (
        <div className="rounded-xl border border-stone-200 bg-white">
          {activeDay.focus && (
            <p className="border-b border-stone-100 px-4 py-2.5 text-xs font-medium text-stone-400">{activeDay.focus}</p>
          )}
          <ul className="divide-y divide-stone-100">
            {activeDay.exercises.map((ex) => {
              const done = ex.status === "done";
              const rowResting = rest?.exerciseId === ex.id;
              return (
                <li
                  key={ex.id}
                  id={`exercise-${ex.id}`}
                  className={cn(
                    "px-4 py-3.5 transition-colors",
                    done && "bg-stone-50/60",
                    highlightId === ex.id && "ring-2 ring-teal-400 ring-offset-1",
                  )}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <ExerciseArt name={ex.name} dimmed={done} className="shrink-0" />
                      <div className="min-w-0">
                        <p className={cn("text-sm font-semibold", done ? "text-stone-400 line-through" : "text-stone-900")}>
                          {ex.name}
                        </p>
                        <p className="mt-0.5 text-xs text-stone-500">
                          {ex.muscleGroup ? `${ex.muscleGroup} · ` : ""}
                          {ex.sets} × {ex.reps}
                          {ex.weightKg != null && ` @ ${ex.weightKg} kg`}
                          {ex.rpe != null && ` · RPE ${ex.rpe}`}
                          {ex.restSec != null && ` · rest ${ex.restSec}s`}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {rowResting && rest && (
                        <span className="flex items-center gap-1 rounded-lg bg-stone-100 px-2.5 py-2 text-xs font-semibold tabular-nums text-stone-700">
                          <Timer className="size-3.5 text-teal-700" />
                          {formatTime(rest.leftSec)}
                        </span>
                      )}
                      {!done && !rowResting && (
                        <button
                          type="button"
                          disabled={busy === ex.id}
                          onClick={() => startRest(ex)}
                          className="press-3d flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 py-2.5 text-sm font-medium text-stone-600 transition-colors hover:border-stone-300 hover:text-stone-900 disabled:opacity-50 [--press-color:rgba(215,201,163,0.9)]"
                        >
                          <Timer className="size-4" />
                          Rest
                        </button>
                      )}
                      <button
                        type="button"
                        aria-pressed={done}
                        disabled={busy === ex.id}
                        onClick={() => toggleDone(ex)}
                        className={cn(
                          "press-3d flex items-center gap-1.5 rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors disabled:opacity-50",
                          done
                            ? "bg-teal-700 text-white hover:bg-teal-800 [--press-color:rgba(11,10,4,0.95)]"
                            : "border border-teal-200 bg-teal-50 text-teal-800 hover:bg-teal-100 [--press-color:rgba(240,222,144,0.95)]",
                        )}
                      >
                        {done ? <Check className="size-4" /> : <CircleDashed className="size-4" />}
                        {done ? "Done" : "Mark done"}
                      </button>
                    </div>
                  </div>

                  {/* Feel bar — buttons only, no inputs */}
                  <div className="mt-3 flex flex-wrap items-center gap-1.5">
                    <span className="mr-1 text-[11px] font-medium uppercase tracking-wide text-stone-400">How did it feel?</span>
                    {FEELINGS.map((f) => {
                      const selected = ex.feeling === f.value;
                      return (
                        <button
                          key={f.value}
                          type="button"
                          disabled={busy === ex.id}
                          onClick={() => patch(ex.id, { feeling: selected ? null : f.value })}
                          className={cn(
                            "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors disabled:opacity-50",
                            selected
                              ? f.value === "failed"
                                ? "border-red-300 bg-red-50 text-red-700"
                                : f.value === "easy"
                                  ? "border-teal-300 bg-teal-50 text-teal-800"
                                  : "border-stone-300 bg-stone-100 text-stone-800"
                              : "border-stone-200 bg-white text-stone-500 hover:border-stone-300 hover:text-stone-700",
                          )}
                        >
                          {f.label}
                        </button>
                      );
                    })}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {nextIncomplete && activeDay && nextIncomplete.id !== activeDay.id && (
        <button
          type="button"
          onClick={() => setActiveDayId(nextIncomplete.id)}
          className="w-full rounded-lg border border-dashed border-teal-300 bg-teal-50/50 px-4 py-3 text-sm font-medium text-teal-800 transition-colors hover:bg-teal-50"
        >
          Up next: {nextIncomplete.name} →
        </button>
      )}

      {allComplete && (
        <div className="rounded-xl border border-teal-200 bg-teal-50 p-5 text-center">
          <p className="text-sm font-semibold text-teal-900">Week complete 🎉</p>
          <p className="mt-1 text-xs text-teal-700">
            Every movement is checked off and logged. Ask the coach for a fresh split, or start the cycle again.
          </p>
        </div>
      )}

      {/* Sticky rest bar */}
      {rest && (
        <div className="fixed inset-x-0 bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-30 border-t border-stone-200 bg-white/95 backdrop-blur lg:bottom-0">
          <div className="mx-auto w-full max-w-6xl px-4 py-3 sm:px-6">
            <div className="flex items-center gap-4">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-teal-50 text-teal-700">
                <Timer className="size-4" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="truncate text-sm font-semibold text-stone-900">
                    {flashDone ? "Rest over — go!" : `Resting after ${rest.name}`}
                  </p>
                  <p className="text-lg font-bold tabular-nums text-teal-800">{formatTime(rest.leftSec)}</p>
                </div>
                <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-stone-100">
                  <div
                    className="h-full rounded-full bg-teal-600 transition-all duration-1000 ease-linear"
                    style={{ width: `${(rest.leftSec / rest.totalSec) * 100}%` }}
                  />
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => setRest((r) => (r ? { ...r, running: !r.running } : r))}
                  className="flex items-center gap-1.5 rounded-lg border border-stone-200 px-3 py-2 text-sm font-medium text-stone-700 transition-colors hover:bg-stone-100"
                >
                  {rest.running ? <Pause className="size-4" /> : <Play className="size-4" />}
                  {rest.running ? "Pause" : "Resume"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRest(null);
                    highlightNext();
                  }}
                  className="press-3d flex items-center gap-1.5 rounded-lg bg-teal-700 px-3 py-2 text-sm font-semibold text-white transition-colors hover:bg-teal-800 [--press-color:rgba(11,10,4,0.95)]"
                >
                  <SkipForward className="size-4" />
                  Skip
                </button>
              </div>
            </div>
            {nextExercise && !flashDone && (
              <p className="mt-1.5 text-[11px] text-stone-400">Next up: {nextExercise.name}</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
