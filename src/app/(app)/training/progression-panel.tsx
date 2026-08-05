"use client";

import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, TrendingUp } from "lucide-react";
import { Alert, Badge, Card, EmptyState, Select } from "@/components/ui";
import { ProgressionChart } from "@/components/charts";

interface Plateau {
  exercise: string;
  sessions: number;
  changePct: number | null;
  trend: "progressing" | "plateau" | "insufficient";
  advice: string;
}
interface Point {
  date: string;
  bestE1RM: number;
}

export function ProgressionPanel({ loggedExercises }: { loggedExercises: string[] }) {
  const [plateaus, setPlateaus] = useState<Plateau[]>([]);
  const [selected, setSelected] = useState<string>("");
  const [points, setPoints] = useState<Point[]>([]);
  const [loadedFor, setLoadedFor] = useState<string | null>(null);

  const options = useMemo(() => [...new Set(loggedExercises)].sort(), [loggedExercises]);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/stats/progression")
      .then((r) => r.json())
      .then((d) => {
        if (!cancelled) setPlateaus(d.plateaus ?? []);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!selected) return;
    let cancelled = false;
    fetch(`/api/stats/progression?exercise=${encodeURIComponent(selected)}`)
      .then((r) => r.json())
      .then((d) => {
        if (cancelled) return;
        setPoints(d.progression ?? []);
        setLoadedFor(selected);
      })
      .catch(() => {
        if (!cancelled) setLoadedFor(selected);
      });
    return () => {
      cancelled = true;
    };
  }, [selected]);

  // Derived: loading while a selection is pending; stale points are not shown.
  const loading = selected !== "" && loadedFor !== selected;
  const shownPoints = selected ? points : [];

  const plateauForSelected = plateaus.find((p) => p.exercise === selected);

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <Card title="Strength progression" subtitle="Best estimated 1RM per session (Epley formula)">
        <div className="space-y-3">
          {options.length === 0 ? (
            <EmptyState title="No exercises logged yet" body="Log a few workouts and this chart will track each lift over time." />
          ) : (
            <>
              <Select value={selected} onChange={(e) => setSelected(e.target.value)}>
                <option value="">Select an exercise…</option>
                {options.map((ex) => (
                  <option key={ex} value={ex}>
                    {ex}
                  </option>
                ))}
              </Select>
              {selected && (
                <div>
                  {loading ? (
                    <p className="py-8 text-center text-sm text-stone-400">Loading…</p>
                  ) : shownPoints.length >= 2 ? (
                    <ProgressionChart points={shownPoints.map((p) => ({ date: p.date, e1rm: p.bestE1RM }))} />
                  ) : (
                    <p className="py-8 text-center text-sm text-stone-400">Not enough sessions for a trend yet.</p>
                  )}
                  {plateauForSelected && (
                    <Badge
                      tone={
                        plateauForSelected.trend === "plateau"
                          ? "amber"
                          : plateauForSelected.trend === "progressing"
                            ? "teal"
                            : "neutral"
                      }
                    >
                      {plateauForSelected.trend === "plateau"
                        ? "Possible plateau"
                        : plateauForSelected.trend === "progressing"
                          ? "Progressing"
                          : "Insufficient data"}
                    </Badge>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </Card>

      <Card className="lg:col-span-2" title="Plateau detection" subtitle="Comparing estimated 1RM across sessions">
        {plateaus.length === 0 ? (
          <div className="flex items-center gap-2 py-8 text-sm text-stone-400">
            <TrendingUp className="size-4" />
            Log at least three sessions on the same lift for the detector to run.
          </div>
        ) : (
          <ul className="space-y-3">
            {plateaus.map((p) => (
              <li key={p.exercise} className="flex items-start justify-between gap-4 rounded-lg border border-stone-200 p-3.5">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold text-stone-900">{p.exercise}</p>
                    <Badge tone={p.trend === "plateau" ? "amber" : p.trend === "progressing" ? "teal" : "neutral"}>
                      {p.trend === "plateau"
                        ? `Stalled · ${p.changePct}%`
                        : p.trend === "progressing"
                          ? `+${p.changePct}%`
                          : `${p.sessions} session${p.sessions === 1 ? "" : "s"}`}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs leading-5 text-stone-500">{p.advice}</p>
                </div>
                <button
                  onClick={() => setSelected(p.exercise)}
                  className="shrink-0 rounded-lg px-2.5 py-1.5 text-xs font-medium text-teal-700 transition-colors hover:bg-teal-50"
                >
                  View chart
                </button>
              </li>
            ))}
          </ul>
        )}
        {plateaus.some((p) => p.trend === "plateau") && (
          <Alert tone="amber" className="mt-4 flex items-start gap-2">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" />
            <span>
              Stalls detected. Try a deload week, add 2.5–5% volume, or switch to a harder variation of the lift.
            </span>
          </Alert>
        )}
      </Card>
    </div>
  );
}
