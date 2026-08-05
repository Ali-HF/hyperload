"use client";

import { useState } from "react";
import Link from "next/link";
import { Button, Textarea } from "@/components/ui";
import { cn } from "@/lib/utils";
import { Check, ChevronRight } from "lucide-react";

export interface SplitResult {
  id: string;
  title: string;
  source: string;
  plan: {
    title: string;
    overview: string;
    days: {
      name: string;
      focus: string;
      exercises: {
        name: string;
        muscleGroup: string;
        sets: number;
        reps: string;
        weightKg: number | null;
        rpe: number | null;
        restSec: number | null;
      }[];
    }[];
  };
}

const DAYS = [2, 3, 4, 5, 6];
const GOALS = [
  { value: "strength", label: "Get stronger", hint: "low reps, heavier loads" },
  { value: "hypertrophy", label: "Build muscle", hint: "moderate reps, more volume" },
  { value: "fat loss", label: "Lose fat", hint: "keep muscle, manage fatigue" },
  { value: "general fitness", label: "General fitness", hint: "balanced, sustainable" },
];
const EXPERIENCE = [
  { value: "beginner", label: "Beginner", hint: "under a year of consistent lifting" },
  { value: "intermediate", label: "Intermediate", hint: "1–3 years" },
  { value: "advanced", label: "Advanced", hint: "3+ years" },
];
const EQUIPMENT = ["Barbell", "Dumbbells", "Machine", "Cables", "Bodyweight", "Kettlebell"];
const STYLES = ["Let the coach decide", "Upper / Lower", "Push Pull Legs", "Full Body", "Body-part split"];

const STEPS = ["Days per week", "Goal", "Experience", "Equipment", "Style", "Anything else?"];

export function SplitWizard({ onGenerated }: { onGenerated: (result: SplitResult) => void }) {
  const [step, setStep] = useState(0);
  const [days, setDays] = useState<number | null>(null);
  const [goal, setGoal] = useState<string | null>(null);
  const [experience, setExperience] = useState<string | null>(null);
  const [equipment, setEquipment] = useState<string[]>([]);
  const [style, setStyle] = useState<string>(STYLES[0]);
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function canContinue(): boolean {
    if (step === 0) return days !== null;
    if (step === 1) return goal !== null;
    if (step === 2) return experience !== null;
    return true;
  }

  async function generate() {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/ai/split", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          daysPerWeek: days,
          goal,
          experience,
          equipment,
          splitStyle: style === STYLES[0] ? undefined : style,
          notes: notes.trim() || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Could not generate the split. Please try again.");
        setLoading(false);
        return;
      }
      onGenerated(data as SplitResult);
    } catch {
      setError("Something went wrong. Please try again.");
    }
    setLoading(false);
  }

  return (
    <div>
      {/* Step progress */}
      <div className="mb-5 flex items-center gap-1.5">
        {STEPS.map((label, i) => (
          <div key={label} className="flex flex-1 flex-col gap-1">
            <div
              className={cn(
                "h-1 rounded-full transition-colors",
                i <= step ? "bg-teal-600" : "bg-stone-200",
              )}
            />
            <span className={cn("text-[10px] font-medium", i === step ? "text-teal-800" : "text-stone-400")}>
              {label}
            </span>
          </div>
        ))}
      </div>

      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}

      {step === 0 && (
        <Step title="How many days a week can you train?" hint="Be realistic — consistency beats a perfect plan you skip.">
          <div className="grid grid-cols-5 gap-2">
            {DAYS.map((d) => (
              <OptionButton key={d} active={days === d} onClick={() => setDays(d)} label={`${d}`} sub={d <= 3 ? "light" : d >= 5 ? "intense" : "balanced"} />
            ))}
          </div>
        </Step>
      )}

      {step === 1 && (
        <Step title="What's your main goal right now?">
          <div className="grid gap-2 sm:grid-cols-2">
            {GOALS.map((g) => (
              <OptionButton key={g.value} active={goal === g.value} onClick={() => setGoal(g.value)} label={g.label} sub={g.hint} />
            ))}
          </div>
        </Step>
      )}

      {step === 2 && (
        <Step title="How long have you been training?">
          <div className="grid gap-2">
            {EXPERIENCE.map((e) => (
              <OptionButton key={e.value} active={experience === e.value} onClick={() => setExperience(e.value)} label={e.label} sub={e.hint} />
            ))}
          </div>
        </Step>
      )}

      {step === 3 && (
        <Step title="What equipment do you have?" hint="Tap everything available — the plan will only use these.">
          <div className="flex flex-wrap gap-2">
            {EQUIPMENT.map((e) => {
              const active = equipment.includes(e);
              return (
                <button
                  key={e}
                  type="button"
                  onClick={() => setEquipment(active ? equipment.filter((x) => x !== e) : [...equipment, e])}
                  className={cn(
                    "flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm font-medium transition-colors",
                    active
                      ? "border-teal-600 bg-teal-50 text-teal-900"
                      : "border-stone-200 bg-white text-stone-600 hover:border-stone-300 hover:bg-stone-50",
                  )}
                >
                  {active && <Check className="size-3.5" />}
                  {e}
                </button>
              );
            })}
          </div>
        </Step>
      )}

      {step === 4 && (
        <Step title="Any split style you like?">
          <div className="grid gap-2 sm:grid-cols-2">
            {STYLES.map((s) => (
              <OptionButton key={s} active={style === s} onClick={() => setStyle(s)} label={s} />
            ))}
          </div>
        </Step>
      )}

      {step === 5 && (
        <Step title="Anything the coach should know?" hint="Injuries, limitations, weak points, schedule — optional.">
          <Textarea
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="e.g. My right shoulder clicks on pressing, I can only train after work, deadlifts bother my lower back…"
          />
        </Step>
      )}

      <div className="mt-6 flex items-center gap-3">
        {step > 0 && (
          <Button variant="secondary" onClick={() => setStep(step - 1)} disabled={loading}>
            Back
          </Button>
        )}
        {step < STEPS.length - 1 ? (
          <Button onClick={() => canContinue() && setStep(step + 1)} disabled={!canContinue()}>
            Next <ChevronRight className="size-4" />
          </Button>
        ) : (
          <Button onClick={generate} loading={loading}>
            {loading ? "Building your split…" : "Generate my split"}
          </Button>
        )}
      </div>
    </div>
  );
}

function Step({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <h4 className="text-[15px] font-semibold text-stone-900">{title}</h4>
      {hint && <p className="mt-0.5 text-xs text-stone-500">{hint}</p>}
      <div className="mt-4">{children}</div>
    </div>
  );
}

function OptionButton({ active, onClick, label, sub }: { active: boolean; onClick: () => void; label: string; sub?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "rounded-lg border px-3 py-2.5 text-left transition-colors",
        active
          ? "border-teal-600 bg-teal-50"
          : "border-stone-200 bg-white hover:border-stone-300 hover:bg-stone-50",
      )}
    >
      <span className={cn("block text-sm font-medium", active ? "text-teal-900" : "text-stone-700")}>{label}</span>
      {sub && <span className="block text-[11px] leading-4 text-stone-400">{sub}</span>}
    </button>
  );
}

export function SplitPlanView({ result }: { result: SplitResult }) {
  const total = result.plan.days.reduce((n, d) => n + d.exercises.length, 0);
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-teal-700">{result.source === "gemini" ? "Generated by Gemini" : "Built from your catalogue + lifts"}</p>
          <h3 className="mt-0.5 text-lg font-semibold text-stone-900">{result.plan.title}</h3>
          <p className="mt-1 text-sm leading-6 text-stone-500">{result.plan.overview}</p>
        </div>
        <Link
          href="/today"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-800"
        >
          <Check className="size-4" />
          Run it in Today
        </Link>
      </div>

      <div className="space-y-3">
        {result.plan.days.map((day, i) => (
          <div key={i} className="rounded-xl border border-stone-200">
            <div className="flex items-center justify-between border-b border-stone-100 px-4 py-3">
              <div>
                <p className="text-sm font-semibold text-stone-900">{day.name}</p>
                <p className="text-xs text-stone-400">{day.focus}</p>
              </div>
              <span className="rounded-full bg-stone-100 px-2.5 py-1 text-[11px] font-medium text-stone-500">
                {day.exercises.length} exercises
              </span>
            </div>
            <ul className="divide-y divide-stone-100">
              {day.exercises.map((ex, j) => (
                <li key={j} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-stone-800">{ex.name}</p>
                    <p className="text-[11px] text-stone-400">{ex.muscleGroup}</p>
                  </div>
                  <div className="flex items-center gap-2 text-xs font-medium text-stone-600">
                    <span className="rounded-md bg-stone-100 px-2 py-1">{ex.sets} × {ex.reps}</span>
                    {ex.weightKg != null && <span className="rounded-md bg-stone-100 px-2 py-1">{ex.weightKg} kg</span>}
                    {ex.rpe != null && <span className="rounded-md bg-stone-100 px-2 py-1">RPE {ex.rpe}</span>}
                    {ex.restSec != null && ex.restSec > 0 && (
                      <span className="hidden rounded-md bg-stone-100 px-2 py-1 sm:inline">
                        {ex.restSec < 60 ? `${ex.restSec}s` : `${Math.round(ex.restSec / 60)} min`} rest
                      </span>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <p className="mt-3 text-xs text-stone-400">{total} movements across {result.plan.days.length} days — check them off as you go in Today.</p>
    </div>
  );
}
