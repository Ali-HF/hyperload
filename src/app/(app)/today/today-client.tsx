"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Check, CircleDashed, Play } from "lucide-react";
import { cn } from "@/lib/utils";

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

const FEELINGS: { value: string; label: string }[] = [
  { value: "easy", label: "Too easy" },
  { value: "good", label: "Felt good" },
  { value: "tough", label: "Tough" },
  { value: "failed", label: "Failed" },
];

export function TodayClient({ plan }: { plan: { id: string; title: string; days: Day[] } | null }) {
  const [days, setDays] = useState<Day[]>(plan?.days ?? []);
  // Open the next day that still has work to do, falling back to day one.
  const [activeDayId, setActiveDayId] = useState<string | null>(() => {
    const next = plan?.days.find((d) => d.exercises.some((e) => e.status !== "done"));
    return next?.id ?? plan?.days[0]?.id ?? null;
  });
  const [busy, setBusy] = useState<string | null>(null);

  const activeDay = useMemo(() => {
    if (days.length === 0) return null;
    return days.find((d) => d.id === activeDayId) ?? days[0];
  }, [days, activeDayId]);

  const dayTotal = activeDay?.exercises.length ?? 0;
  const dayDone = activeDay?.exercises.filter((e) => e.status === "done").length ?? 0;
  const nextIncomplete = days.find((d) => d.exercises.some((e) => e.status !== "done"));
  const allComplete = days.length > 0 && days.every((d) => d.exercises.every((e) => e.status === "done"));

  async function patch(
    id: string,
    payload: { status?: "done" | "pending"; feeling?: string | null },
  ) {
    setBusy(id);
    try {
      const res = await fetch("/api/plan/exercise", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ exerciseId: id, ...payload }),
      });
      if (!res.ok) return;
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
    } finally {
      setBusy(null);
    }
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
          className="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-800"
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
                "flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold transition-colors",
                isActive
                  ? "border-teal-700 bg-teal-700 text-white"
                  : done
                    ? "border-teal-200 bg-teal-50 text-teal-800"
                    : "border-stone-200 bg-white text-stone-600 hover:border-stone-300",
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
              return (
                <li key={ex.id} className={cn("px-4 py-3.5 transition-colors", done && "bg-stone-50/60")}>
                  <div className="flex flex-wrap items-center justify-between gap-3">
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
                    <button
                      type="button"
                      aria-pressed={done}
                      disabled={busy === ex.id}
                      onClick={() => patch(ex.id, { status: done ? "pending" : "done" })}
                      className={cn(
                        "flex items-center gap-1.5 rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors disabled:opacity-50",
                        done
                          ? "bg-teal-700 text-white hover:bg-teal-800"
                          : "border border-teal-200 bg-teal-50 text-teal-800 hover:bg-teal-100",
                      )}
                    >
                      {done ? <Check className="size-4" /> : <CircleDashed className="size-4" />}
                      {done ? "Done" : "Mark done"}
                    </button>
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
    </div>
  );
}
