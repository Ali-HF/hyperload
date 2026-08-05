"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Field, Input, Select, Textarea } from "@/components/ui";

interface Profile {
  name: string | null;
  age: number | null;
  sex: string | null;
  heightCm: number | null;
  trainingYears: number | null;
  goals: string | null;
  preferredSplit: string | null;
  gymEquipment: string | null;
  dailyCalorieTarget: number | null;
  dailyProteinTarget: number | null;
}

export function ProfileForm({ initial }: { initial: Profile }) {
  const router = useRouter();
  const [form, setForm] = useState<Profile>(initial);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function set<K extends keyof Profile>(key: K, value: Profile[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Could not save your profile.");
        setLoading(false);
        return;
      }
      setSaved(true);
      router.refresh();
      setTimeout(() => setSaved(false), 4000);
    } catch {
      setError("Something went wrong saving your profile.");
    }
    setLoading(false);
  }

  const num = (v: string) => (v === "" ? null : Number(v));

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Name">
          <Input value={form.name ?? ""} onChange={(e) => set("name", e.target.value)} placeholder="Alex" />
        </Field>
        <Field label="Age">
          <Input
            type="number"
            min={13}
            max={100}
            value={form.age ?? ""}
            onChange={(e) => set("age", num(e.target.value))}
          />
        </Field>
        <Field label="Sex">
          <Select value={form.sex ?? ""} onChange={(e) => set("sex", e.target.value || null)}>
            <option value="">Prefer not to say</option>
            <option value="male">Male</option>
            <option value="female">Female</option>
            <option value="other">Other</option>
          </Select>
        </Field>
        <Field label="Height (cm)">
          <Input type="number" min={50} max={260} step="0.5" value={form.heightCm ?? ""} onChange={(e) => set("heightCm", num(e.target.value))} />
        </Field>
        <Field label="Training experience (years)">
          <Input type="number" min={0} max={60} step="0.5" value={form.trainingYears ?? ""} onChange={(e) => set("trainingYears", num(e.target.value))} />
        </Field>
        <Field label="Preferred split">
          <Select value={form.preferredSplit ?? ""} onChange={(e) => set("preferredSplit", e.target.value || null)}>
            <option value="">Let the coach decide</option>
            <option value="PPL">Push / Pull / Legs</option>
            <option value="UpperLower">Upper / Lower</option>
            <option value="FullBody">Full Body</option>
            <option value="Arnold">Arnold (6-day)</option>
            <option value="Bro">Bodypart split</option>
          </Select>
        </Field>
        <Field label="Daily calorie target" hint="kcal">
          <Input type="number" min={800} max={10000} value={form.dailyCalorieTarget ?? ""} onChange={(e) => set("dailyCalorieTarget", num(e.target.value))} />
        </Field>
        <Field label="Daily protein target" hint="grams">
          <Input type="number" min={0} max={1000} value={form.dailyProteinTarget ?? ""} onChange={(e) => set("dailyProteinTarget", num(e.target.value))} />
        </Field>
      </div>

      <Field label="Available equipment" hint="comma-separated">
        <Input
          value={form.gymEquipment ?? ""}
          onChange={(e) => set("gymEquipment", e.target.value)}
          placeholder="barbell, dumbbells, rack, cables, machine"
        />
      </Field>

      <Field label="Goals" hint="what the coach optimises for">
        <Textarea
          rows={3}
          value={form.goals ?? ""}
          onChange={(e) => set("goals", e.target.value)}
          placeholder="Build muscle on a slow cut, keep bench and squat progressing, add 2kg lean mass by summer…"
        />
      </Field>

      <div className="flex items-center gap-3">
        <Button type="submit" loading={loading}>
          Save profile
        </Button>
        {saved && <span className="text-sm font-medium text-teal-700">Saved ✓</span>}
        {error && <span className="text-sm text-red-600">{error}</span>}
      </div>
    </form>
  );
}
