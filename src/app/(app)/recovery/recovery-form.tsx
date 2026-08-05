"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Field, Input, Slider, Textarea } from "@/components/ui";
import { toDateInputValue } from "@/lib/utils";

interface SliderState {
  dietAdherence: number | null;
  hunger: number | null;
  energy: number | null;
  digestion: number | null;
  soreness: number | null;
  jointNiggles: number | null;
  fatigue: number | null;
}

const INITIAL: SliderState = {
  dietAdherence: null,
  hunger: null,
  energy: null,
  digestion: null,
  soreness: null,
  jointNiggles: null,
  fatigue: null,
};

export function RecoveryForm() {
  const router = useRouter();
  const [date, setDate] = useState(toDateInputValue());
  const [values, setValues] = useState<SliderState>(INITIAL);
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  const anyLogged = Object.values(values).some((v) => v !== null) || notes.trim() !== "";

  function set<K extends keyof SliderState>(key: K, value: number) {
    setValues((v) => ({ ...v, [key]: value }));
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!anyLogged) {
      setError("Rate at least one metric.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/recovery", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date, notes: notes || null, ...values }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Could not save the log.");
        setLoading(false);
        return;
      }
      setValues(INITIAL);
      setNotes("");
      setSuccess(true);
      router.refresh();
      setTimeout(() => setSuccess(false), 4000);
    } catch {
      setError("Something went wrong saving the log.");
    }
    setLoading(false);
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <Field label="Date">
        <Input type="date" className="w-40" value={date} onChange={(e) => setDate(e.target.value)} />
      </Field>

      <div className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
        <Slider label="Energy" value={values.energy} onChange={(v) => set("energy", v)} />
        <Slider label="Soreness" value={values.soreness} onChange={(v) => set("soreness", v)} hint="higher = more sore" />
        <Slider label="Fatigue" value={values.fatigue} onChange={(v) => set("fatigue", v)} hint="higher = more tired" />
        <Slider label="Joint niggles" value={values.jointNiggles} onChange={(v) => set("jointNiggles", v)} hint="higher = more niggles" />
        <Slider label="Diet adherence" value={values.dietAdherence} onChange={(v) => set("dietAdherence", v)} hint="higher = more on plan" />
        <Slider label="Hunger" value={values.hunger} onChange={(v) => set("hunger", v)} />
        <Slider label="Digestion" value={values.digestion} onChange={(v) => set("digestion", v)} />
      </div>

      <Field label="Notes" hint="optional">
        <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Anything affecting your readiness…" />
      </Field>

      <div className="flex items-center gap-3">
        <Button type="submit" loading={loading}>
          Save recovery log
        </Button>
        {success && <span className="text-sm font-medium text-teal-700">Saved ✓</span>}
        {error && <span className="text-sm text-red-600">{error}</span>}
      </div>
    </form>
  );
}
