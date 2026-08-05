"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Field, Input } from "@/components/ui";
import { toDateInputValue } from "@/lib/utils";

export function NutritionForm() {
  const router = useRouter();
  const [date, setDate] = useState(toDateInputValue());
  const [calories, setCalories] = useState("");
  const [protein, setProtein] = useState("");
  const [carbs, setCarbs] = useState("");
  const [fat, setFat] = useState("");
  const [fiber, setFiber] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!calories || !protein) {
      setError("Calories and protein are required.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/nutrition", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date,
          calories,
          protein,
          carbs: carbs || null,
          fat: fat || null,
          fiber: fiber || null,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Could not save the entry.");
        setLoading(false);
        return;
      }
      setCalories("");
      setProtein("");
      setCarbs("");
      setFat("");
      setFiber("");
      setSuccess(true);
      router.refresh();
      setTimeout(() => setSuccess(false), 4000);
    } catch {
      setError("Something went wrong saving the entry.");
    }
    setLoading(false);
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-3">
      <Field label="Date">
        <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
      </Field>
      <Field label="Calories">
        <Input type="number" min={0} inputMode="numeric" value={calories} onChange={(e) => setCalories(e.target.value)} placeholder="2200" required />
      </Field>
      <Field label="Protein (g)" hint="priority macro">
        <Input type="number" min={0} inputMode="numeric" value={protein} onChange={(e) => setProtein(e.target.value)} placeholder="160" required />
      </Field>
      <Field label="Carbs (g)">
        <Input type="number" min={0} inputMode="numeric" value={carbs} onChange={(e) => setCarbs(e.target.value)} placeholder="200" />
      </Field>
      <Field label="Fat (g)">
        <Input type="number" min={0} inputMode="numeric" value={fat} onChange={(e) => setFat(e.target.value)} placeholder="70" />
      </Field>
      <Field label="Fiber (g)">
        <Input type="number" min={0} inputMode="numeric" value={fiber} onChange={(e) => setFiber(e.target.value)} placeholder="30" />
      </Field>
      <div className="flex items-center gap-3 sm:col-span-3">
        <Button type="submit" loading={loading}>
          Save entry
        </Button>
        {success && <span className="text-sm font-medium text-teal-700">Saved ✓</span>}
        {error && <span className="text-sm text-red-600">{error}</span>}
      </div>
    </form>
  );
}

export function BodyWeightForm() {
  const router = useRouter();
  const [date, setDate] = useState(toDateInputValue());
  const [weightKg, setWeightKg] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!weightKg) {
      setError("Enter your weight.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/bodyweight", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date, weightKg }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Could not save the weigh-in.");
        setLoading(false);
        return;
      }
      setWeightKg("");
      setSuccess(true);
      router.refresh();
      setTimeout(() => setSuccess(false), 4000);
    } catch {
      setError("Something went wrong saving the weigh-in.");
    }
    setLoading(false);
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-wrap items-end gap-3">
      <Field label="Date" className="w-36">
        <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
      </Field>
      <Field label="Body weight (kg)" hint="morning, fasted">
        <Input
          type="number"
          min={20}
          step="0.1"
          inputMode="decimal"
          value={weightKg}
          onChange={(e) => setWeightKg(e.target.value)}
          placeholder="78.4"
          className="w-32"
          required
        />
      </Field>
      <Button type="submit" loading={loading}>
        Log weigh-in
      </Button>
      {success && <span className="text-sm font-medium text-teal-700">Saved ✓</span>}
      {error && <span className="text-sm text-red-600">{error}</span>}
    </form>
  );
}
