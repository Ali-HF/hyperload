"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Field, Input, Select } from "@/components/ui";
import { toDateInputValue } from "@/lib/utils";

export function MeasurementsForm() {
  const router = useRouter();
  const [date, setDate] = useState(toDateInputValue());
  const [waist, setWaist] = useState("");
  const [chest, setChest] = useState("");
  const [arm, setArm] = useState("");
  const [thigh, setThigh] = useState("");
  const [bodyFat, setBodyFat] = useState("");
  const [method, setMethod] = useState("tape");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!waist && !chest && !arm && !thigh && !bodyFat) {
      setError("Enter at least one measurement.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/measurements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date,
          waistCm: waist || null,
          chestCm: chest || null,
          armCm: arm || null,
          thighCm: thigh || null,
          bodyFatPct: bodyFat || null,
          method,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Could not save the measurements.");
        setLoading(false);
        return;
      }
      setWaist(""); setChest(""); setArm(""); setThigh(""); setBodyFat("");
      setSuccess(true);
      router.refresh();
      setTimeout(() => setSuccess(false), 4000);
    } catch {
      setError("Something went wrong saving the measurements.");
    }
    setLoading(false);
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <Field label="Date" className="w-36">
          <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>
        <Field label="Method" className="w-44">
          <Select value={method} onChange={(e) => setMethod(e.target.value)}>
            <option value="tape">Tape measure</option>
            <option value="dexa">DEXA scan</option>
            <option value="calipers">Skinfold calipers</option>
            <option value="bioimpedance">Bioimpedance scale</option>
            <option value="estimate">Estimate</option>
          </Select>
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Waist (cm)">
          <Input type="number" min={20} step="0.1" value={waist} onChange={(e) => setWaist(e.target.value)} placeholder="84.5" />
        </Field>
        <Field label="Chest (cm)">
          <Input type="number" min={20} step="0.1" value={chest} onChange={(e) => setChest(e.target.value)} placeholder="102" />
        </Field>
        <Field label="Arm (cm)" hint="relaxed">
          <Input type="number" min={10} step="0.1" value={arm} onChange={(e) => setArm(e.target.value)} placeholder="36" />
        </Field>
        <Field label="Thigh (cm)">
          <Input type="number" min={10} step="0.1" value={thigh} onChange={(e) => setThigh(e.target.value)} placeholder="58" />
        </Field>
        <Field label="Body fat (%)">
          <Input type="number" min={1} max={70} step="0.1" value={bodyFat} onChange={(e) => setBodyFat(e.target.value)} placeholder="18.5" />
        </Field>
      </div>

      <div className="flex items-center gap-3">
        <Button type="submit" loading={loading}>
          Save measurements
        </Button>
        {success && <span className="text-sm font-medium text-teal-700">Saved ✓</span>}
        {error && <span className="text-sm text-red-600">{error}</span>}
      </div>
    </form>
  );
}
