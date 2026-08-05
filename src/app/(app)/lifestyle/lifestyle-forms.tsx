"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Field, Input, Select, Slider, Textarea } from "@/components/ui";
import { toDateInputValue } from "@/lib/utils";

export function SleepForm() {
  const router = useRouter();
  const [date, setDate] = useState(toDateInputValue());
  const [hours, setHours] = useState("");
  const [quality, setQuality] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!hours) {
      setError("Enter sleep duration.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/sleep", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date, hours, quality }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Could not save sleep.");
        setLoading(false);
        return;
      }
      setHours("");
      setQuality(null);
      setSuccess(true);
      router.refresh();
      setTimeout(() => setSuccess(false), 4000);
    } catch {
      setError("Something went wrong saving sleep.");
    }
    setLoading(false);
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <div className="flex flex-wrap items-end gap-3">
        <Field label="Date" className="w-36">
          <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>
        <Field label="Hours slept" className="w-32">
          <Input
            type="number"
            min={0}
            max={24}
            step="0.5"
            inputMode="decimal"
            value={hours}
            onChange={(e) => setHours(e.target.value)}
            placeholder="7.5"
            required
          />
        </Field>
      </div>

      <Slider label="Sleep quality" value={quality} onChange={setQuality} hint="higher = better" />

      <div className="flex items-center gap-3">
        <Button type="submit" loading={loading}>
          Save sleep
        </Button>
        {success && <span className="text-sm font-medium text-teal-700">Saved ✓</span>}
        {error && <span className="text-sm text-red-600">{error}</span>}
      </div>
    </form>
  );
}

export function LifestyleForm() {
  const router = useRouter();
  const [date, setDate] = useState(toDateInputValue());
  const [stress, setStress] = useState<number | null>(null);
  const [steps, setSteps] = useState("");
  const [hydration, setHydration] = useState("");
  const [menstrual, setMenstrual] = useState("none");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (stress === null && !steps && !hydration) {
      setError("Log at least one factor.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/lifestyle", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date,
          stress,
          steps: steps || null,
          hydrationL: hydration || null,
          menstrual: menstrual === "none" ? null : menstrual,
          notes: notes || null,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Could not save the check-in.");
        setLoading(false);
        return;
      }
      setStress(null);
      setSteps("");
      setHydration("");
      setNotes("");
      setSuccess(true);
      router.refresh();
      setTimeout(() => setSuccess(false), 4000);
    } catch {
      setError("Something went wrong saving the check-in.");
    }
    setLoading(false);
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <div className="flex flex-wrap items-end gap-3">
        <Field label="Date" className="w-36">
          <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>
        <Field label="Steps (NEAT)" className="w-36">
          <Input type="number" min={0} inputMode="numeric" value={steps} onChange={(e) => setSteps(e.target.value)} placeholder="9000" />
        </Field>
        <Field label="Hydration (L)" className="w-32">
          <Input type="number" min={0} max={20} step="0.1" inputMode="decimal" value={hydration} onChange={(e) => setHydration(e.target.value)} placeholder="3.0" />
        </Field>
        <Field label="Menstrual phase" hint="optional" className="w-40">
          <Select value={menstrual} onChange={(e) => setMenstrual(e.target.value)}>
            <option value="none">Not tracking</option>
            <option value="period">Period</option>
            <option value="follicular">Follicular</option>
            <option value="ovulation">Ovulation</option>
            <option value="luteal">Luteal</option>
          </Select>
        </Field>
      </div>

      <Slider label="Stress" value={stress} onChange={setStress} hint="higher = more stressed" />

      <Field label="Notes" hint="optional">
        <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Anything else worth noting…" />
      </Field>

      <div className="flex items-center gap-3">
        <Button type="submit" loading={loading}>
          Save check-in
        </Button>
        {success && <span className="text-sm font-medium text-teal-700">Saved ✓</span>}
        {error && <span className="text-sm text-red-600">{error}</span>}
      </div>
    </form>
  );
}
