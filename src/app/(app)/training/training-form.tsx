"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2, X } from "lucide-react";
import { Button, Field, Input, Select } from "@/components/ui";
import { toDateInputValue } from "@/lib/utils";

const MUSCLE_GROUPS = [
  "Chest", "Back", "Shoulders", "Biceps", "Triceps", "Quads",
  "Hamstrings", "Glutes", "Calves", "Core", "Forearms", "Other",
];
const EQUIPMENT = ["Barbell", "Dumbbell", "Machine", "Cable", "Bodyweight", "Kettlebell", "Band", "Other"];

interface SetRow {
  key: string;
  reps: string;
  weightKg: string;
  rpe: string;
  rir: string;
}

interface ExerciseRow {
  key: string;
  exercise: string;
  muscleGroup: string;
  equipment: string;
  sets: SetRow[];
}

let uid = 0;
const nid = () => `r${++uid}-${Math.random().toString(36).slice(2, 7)}`;

function emptySetRow(): SetRow {
  return { key: nid(), reps: "", weightKg: "", rpe: "", rir: "" };
}
function emptyExercise(): ExerciseRow {
  return { key: nid(), exercise: "", muscleGroup: "Chest", equipment: "Barbell", sets: [emptySetRow()] };
}

export function TrainingForm({ catalogue }: { catalogue: { name: string; muscleGroup: string; equipment: string }[] }) {
  const router = useRouter();
  const [date, setDate] = useState(toDateInputValue());
  const [name, setName] = useState("");
  const [notes, setNotes] = useState("");
  const [exercises, setExercises] = useState<ExerciseRow[]>([emptyExercise()]);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  const datalistId = "exercise-catalogue";

  const lookup = useMemo(() => {
    const map = new Map<string, { muscleGroup: string; equipment: string }>();
    for (const ex of catalogue) {
      if (!map.has(ex.name.toLowerCase())) {
        map.set(ex.name.toLowerCase(), { muscleGroup: ex.muscleGroup, equipment: ex.equipment });
      }
    }
    return map;
  }, [catalogue]);

  function updateExercise(key: string, patch: Partial<ExerciseRow>) {
    setExercises((prev) => prev.map((e) => (e.key === key ? { ...e, ...patch } : e)));
  }

  function addSet(exerciseKey: string) {
    setExercises((prev) =>
      prev.map((e) =>
        e.key === exerciseKey ? { ...e, sets: [...e.sets, emptySetRow()] } : e,
      ),
    );
  }

  function updateSet(exerciseKey: string, setKey: string, patch: Partial<SetRow>) {
    setExercises((prev) =>
      prev.map((e) =>
        e.key === exerciseKey
          ? { ...e, sets: e.sets.map((s) => (s.key === setKey ? { ...s, ...patch } : s)) }
          : e,
      ),
    );
  }

  function removeSet(exerciseKey: string, setKey: string) {
    setExercises((prev) =>
      prev.map((e) => (e.key === exerciseKey ? { ...e, sets: e.sets.filter((s) => s.key !== setKey) } : e)),
    );
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(false);

    const sets = exercises.flatMap((ex) =>
      ex.sets.map((s, i) => ({
        exercise: ex.exercise.trim(),
        muscleGroup: ex.muscleGroup,
        equipment: ex.equipment,
        setNumber: i + 1,
        reps: Number(s.reps),
        weightKg: s.weightKg === "" ? null : Number(s.weightKg),
        rpe: s.rpe === "" ? null : Number(s.rpe),
        rir: s.rir === "" ? null : Number(s.rir),
      })),
    );

    if (sets.some((s) => !s.exercise)) {
      setError("Give every exercise a name.");
      return;
    }
    if (sets.some((s) => !Number.isFinite(s.reps))) {
      setError("Enter reps for every set.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/training/workouts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date, name: name || null, notes: notes || null, sets }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Could not save the workout.");
        setLoading(false);
        return;
      }
      setExercises([emptyExercise()]);
      setName("");
      setNotes("");
      setSuccess(true);
      router.refresh();
      setTimeout(() => setSuccess(false), 4000);
    } catch {
      setError("Something went wrong saving the workout.");
    }
    setLoading(false);
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Date">
          <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>
        <Field label="Workout name" hint="e.g. Push Day A">
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Upper A" />
        </Field>
        <Field label="Notes" hint="optional">
          <Input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Felt strong today" />
        </Field>
      </div>

      <datalist id={datalistId}>
        {catalogue.map((ex) => (
          <option key={ex.name} value={ex.name}>
            {ex.muscleGroup} · {ex.equipment}
          </option>
        ))}
      </datalist>

      <div className="space-y-4">
        {exercises.map((ex) => (
          <div key={ex.key} className="rounded-xl border border-stone-200 bg-white p-4">
            <div className="flex flex-wrap items-start gap-3">
              <Field label="Exercise" className="min-w-44 flex-1">
                <Input
                  list={datalistId}
                  value={ex.exercise}
                  placeholder="Start typing…"
                  onChange={(ev) => {
                    const val = ev.target.value;
                    const known = lookup.get(val.toLowerCase());
                    updateExercise(ex.key, {
                      exercise: val,
                      ...(known ? { muscleGroup: known.muscleGroup, equipment: known.equipment } : {}),
                    });
                  }}
                />
              </Field>
              <Field label="Muscle group" className="w-36">
                <Select value={ex.muscleGroup} onChange={(ev) => updateExercise(ex.key, { muscleGroup: ev.target.value })}>
                  {MUSCLE_GROUPS.map((m) => (
                    <option key={m}>{m}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Equipment" className="w-36">
                <Select value={ex.equipment} onChange={(ev) => updateExercise(ex.key, { equipment: ev.target.value })}>
                  {EQUIPMENT.map((m) => (
                    <option key={m}>{m}</option>
                  ))}
                </Select>
              </Field>
              <button
                type="button"
                aria-label="Remove exercise"
                onClick={() => setExercises((prev) => prev.filter((x) => x.key !== ex.key))}
                className="mt-6 rounded-lg p-2 text-stone-400 transition-colors hover:bg-stone-100 hover:text-red-600"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-120 text-sm">
                <thead>
                  <tr className="text-left text-[11px] uppercase tracking-wide text-stone-400">
                    <th className="py-1.5 pr-2 font-medium">Set</th>
                    <th className="py-1.5 pr-2 font-medium">Reps</th>
                    <th className="py-1.5 pr-2 font-medium">Weight (kg)</th>
                    <th className="py-1.5 pr-2 font-medium">RPE (1–10)</th>
                    <th className="py-1.5 pr-2 font-medium">RIR</th>
                    <th className="py-1.5 font-medium" />
                  </tr>
                </thead>
                <tbody>
                  {ex.sets.map((s, i) => (
                    <tr key={s.key}>
                      <td className="py-1 pr-2 text-stone-500 tabular-nums">{i + 1}</td>
                      <td className="py-1 pr-2">
                        <Input
                          type="number"
                          min={0}
                          inputMode="numeric"
                          className="w-16"
                          value={s.reps}
                          placeholder="8"
                          onChange={(ev) => updateSet(ex.key, s.key, { reps: ev.target.value })}
                        />
                      </td>
                      <td className="py-1 pr-2">
                        <Input
                          type="number"
                          min={0}
                          step="0.5"
                          inputMode="decimal"
                          className="w-20"
                          value={s.weightKg}
                          placeholder="60"
                          onChange={(ev) => updateSet(ex.key, s.key, { weightKg: ev.target.value })}
                        />
                      </td>
                      <td className="py-1 pr-2">
                        <Input
                          type="number"
                          min={1}
                          max={10}
                          step="0.5"
                          className="w-16"
                          value={s.rpe}
                          placeholder="8"
                          onChange={(ev) => updateSet(ex.key, s.key, { rpe: ev.target.value })}
                        />
                      </td>
                      <td className="py-1 pr-2">
                        <Input
                          type="number"
                          min={0}
                          max={20}
                          className="w-16"
                          value={s.rir}
                          placeholder="2"
                          onChange={(ev) => updateSet(ex.key, s.key, { rir: ev.target.value })}
                        />
                      </td>
                      <td className="py-1">
                        <button
                          type="button"
                          aria-label="Remove set"
                          onClick={() => removeSet(ex.key, s.key)}
                          className="rounded-md p-1.5 text-stone-400 transition-colors hover:bg-stone-100 hover:text-red-600"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <button
              type="button"
              onClick={() => addSet(ex.key)}
              className="mt-2 inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium text-teal-700 transition-colors hover:bg-teal-50"
            >
              <Plus className="size-3.5" /> Add set
            </button>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button
          type="button"
          variant="secondary"
          onClick={() => setExercises((prev) => [...prev, emptyExercise()])}
        >
          <Plus className="size-4" /> Add exercise
        </Button>
        <Button type="submit" loading={loading}>
          Save workout
        </Button>
        {success && <span className="text-sm font-medium text-teal-700">Workout saved ✓</span>}
        {error && <span className="text-sm text-red-600">{error}</span>}
      </div>
    </form>
  );
}
