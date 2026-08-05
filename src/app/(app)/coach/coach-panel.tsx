"use client";

import { useEffect, useState } from "react";
import { Trash2 } from "lucide-react";
import { Button, Card, EmptyState, Field, Input, Textarea } from "@/components/ui";
import { Markdown } from "@/components/markdown";
import { SplitWizard, SplitPlanView, type SplitResult } from "./split-wizard";

type Mode = "split" | "nutrition" | "coach";

interface Plan {
  id: string;
  kind: string;
  title: string;
  content: string;
  createdAt: string;
}

interface Alternative {
  name: string;
  equipment: string;
  muscleGroup?: string;
  reason: string;
}

const MODES: { value: Mode; label: string; description: string }[] = [
  { value: "split", label: "Training split", description: "A full weekly programme built from your lifts, volume and plateaus." },
  { value: "nutrition", label: "Nutrition plan", description: "Calories, protein and a day of eating matched to your body weight and goals." },
  { value: "coach", label: "Ask the coach", description: "Any training or nutrition question, answered with your data in mind." },
];

export function CoachPanel({ initialMode }: { initialMode: Mode }) {
  const [mode, setMode] = useState<Mode>(initialMode);
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [current, setCurrent] = useState<Plan | null>(null);
  const [splitResult, setSplitResult] = useState<SplitResult | null>(null);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Alternatives widget state
  const [altExercise, setAltExercise] = useState("");
  const [altEquipment, setAltEquipment] = useState("");
  const [altLoading, setAltLoading] = useState(false);
  const [alternatives, setAlternatives] = useState<Alternative[]>([]);
  const [altSource, setAltSource] = useState("");

  async function loadPlans() {
    const res = await fetch("/api/ai/plans");
    const data = await res.json().catch(() => ({ plans: [] }));
    setPlans(data.plans ?? []);
  }

  useEffect(() => {
    let cancelled = false;
    fetch("/api/ai/plans")
      .then((r) => r.json())
      .then((d) => {
        if (!cancelled) setPlans(d.plans ?? []);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  async function generate() {
    setError(null);
    setLoading(true);
    setCurrent(null);
    try {
      const res = await fetch("/api/ai/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: mode, prompt: question || undefined }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "The coach could not generate a plan. Please try again.");
        setLoading(false);
        return;
      }
      setCurrent(data);
      setQuestion("");
      await loadPlans();
    } catch {
      setError("Something went wrong. Please try again.");
    }
    setLoading(false);
  }

  async function findAlternatives() {
    if (!altExercise.trim()) return;
    setAltLoading(true);
    setAlternatives([]);
    try {
      const res = await fetch("/api/ai/alternatives", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ exercise: altExercise.trim(), equipment: altEquipment.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      setAlternatives(data.alternatives ?? []);
      setAltSource(data.source === "gemini" ? "Gemini" : "catalogue");
    } catch {
      setAlternatives([]);
    }
    setAltLoading(false);
  }

  async function deletePlan(id: string) {
    await fetch(`/api/ai/plans?id=${id}`, { method: "DELETE" });
    if (current?.id === id) setCurrent(null);
    await loadPlans();
  }

  const activeMode = MODES.find((m) => m.value === mode)!;

  return (
    <div className="grid gap-6 lg:grid-cols-5">
      {/* Generate panel */}
      <div className="space-y-6 lg:col-span-3">
        <Card title="Generate a plan" subtitle={activeMode.description}>
          <div className="mb-5 grid gap-2 sm:grid-cols-3">
            {MODES.map((m) => (
              <button
                key={m.value}
                type="button"
                onClick={() => setMode(m.value)}
                className={`rounded-lg border px-3 py-2.5 text-left text-xs font-medium transition-colors ${
                  mode === m.value
                    ? "border-teal-600 bg-teal-50 text-teal-900"
                    : "border-stone-200 bg-white text-stone-600 hover:border-stone-300 hover:bg-stone-50"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {mode === "coach" && (
            <Field label="Your question" className="mb-4">
              <Textarea
                rows={4}
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="e.g. My bench has stalled at 80kg for 3 weeks and my shoulder feels tight — what should I change?"
              />
            </Field>
          )}

          {mode === "split" ? (
            <SplitWizard
              onGenerated={(result) => {
                setSplitResult(result);
                setCurrent(null);
                setError(null);
                loadPlans();
              }}
            />
          ) : (
            <div className="flex items-center gap-3">
              <Button onClick={generate} loading={loading}>
                Generate {activeMode.label.toLowerCase()}
              </Button>
              {error && <span className="text-sm text-red-600">{error}</span>}
            </div>
          )}
        </Card>

        {mode === "split" && splitResult && (
          <Card title="Your training split" subtitle="Saved as your active plan" bodyClassName="p-5">
            <SplitPlanView result={splitResult} />
          </Card>
        )}

        {current && (
          <Card title={current.title} subtitle="Generated just now from your live data" bodyClassName="p-0">
            <div className="max-h-[36rem] overflow-y-auto px-5 py-4">
              <Markdown content={current.content} />
            </div>
          </Card>
        )}

        {!current && !splitResult && !error && !loading && (
          <Card title="How the coach works">
            <ul className="space-y-2.5 text-sm leading-6 text-stone-600">
              {mode === "split" ? (
                <li className="flex gap-2.5">
                  <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-teal-600" />
                  Answer the intake questions — days, goal, equipment — and the coach builds a full week with exact sets, reps and weights for every movement, then you run it from Today.
                </li>
              ) : null}
              <li className="flex gap-2.5">
                <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-teal-600" />
                It reads your last 8 weeks of training — volume per muscle group, best lifts and detected plateaus.
              </li>
              <li className="flex gap-2.5">
                <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-teal-600" />
                It weighs in your nutrition, body-weight trend, recovery, sleep and measurements.
              </li>
              <li className="flex gap-2.5">
                <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-teal-600" />
                Plans come back with exact sets, reps and RPE/RIR, progression rules, and equipment-free alternatives.
              </li>
            </ul>
          </Card>
        )}
      </div>

      {/* Side column */}
      <div className="space-y-6 lg:col-span-2">
        <Card title="Exercise alternatives" subtitle="Find a substitute when equipment is missing">
          <div className="space-y-3">
            <Field label="Exercise">
              <Input value={altExercise} onChange={(e) => setAltExercise(e.target.value)} placeholder="Bench Press" />
            </Field>
            <Field label="Available equipment" hint="comma-separated">
              <Input
                value={altEquipment}
                onChange={(e) => setAltEquipment(e.target.value)}
                placeholder="dumbbells, cables, bodyweight"
              />
            </Field>
            <Button onClick={findAlternatives} loading={altLoading} variant="secondary" className="w-full">
              Find alternatives
            </Button>
            {altSource && (
              <p className="text-xs text-stone-400">
                {altSource === "Gemini" ? "Suggested by Gemini" : "Matched from the exercise catalogue"}
              </p>
            )}
            {alternatives.length > 0 && (
              <ul className="space-y-2">
                {alternatives.map((a) => (
                  <li key={a.name} className="rounded-lg border border-stone-200 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-stone-900">{a.name}</p>
                      <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[11px] font-medium text-stone-600">
                        {a.equipment}
                      </span>
                    </div>
                    {a.muscleGroup && <p className="mt-0.5 text-xs text-stone-400">{a.muscleGroup}</p>}
                    <p className="mt-1 text-xs leading-5 text-stone-500">{a.reason}</p>
                  </li>
                ))}
              </ul>
            )}
            {!altLoading && alternatives.length === 0 && altExercise && (
              <p className="text-xs text-stone-400">No substitutes found — try another exercise.</p>
            )}
          </div>
        </Card>

        <Card title="Past plans" subtitle="Everything the coach has generated">
          {plans.length === 0 ? (
            <EmptyState title="No plans yet" body="Generated splits and nutrition plans are saved here." />
          ) : (
            <ul className="space-y-2">
              {plans.map((p) => (
                <li key={p.id} className="rounded-lg border border-stone-200">
                  <div className="flex items-center justify-between gap-2 px-3 py-2.5">
                    <button
                      onClick={() => setExpandedId(expandedId === p.id ? null : p.id)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <span className="block truncate text-sm font-medium text-stone-900">{p.title}</span>
                      <span className="text-[11px] text-stone-400">
                        {new Date(p.createdAt).toLocaleDateString()} · {p.kind}
                      </span>
                    </button>
                    <button
                      onClick={() => deletePlan(p.id)}
                      aria-label="Delete plan"
                      className="rounded-md p-1.5 text-stone-400 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                  {expandedId === p.id && (
                    <div className="max-h-72 overflow-y-auto border-t border-stone-100 px-3 py-2.5">
                      <Markdown content={p.content} />
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
