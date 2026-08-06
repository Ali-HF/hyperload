"use client";

import { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

interface ChartColors {
  grid: string;
  axis: string;
  line: string;
  bar: string;
  highlight: string;
  gold: string;
  tooltipBorder: string;
  tooltipShadow: string;
  polar: string;
  palette: string[];
}

function readChartColors(): ChartColors {
  const s =
    typeof window === "undefined" ? null : getComputedStyle(document.documentElement);
  const v = (name: string, fallback: string) =>
    s ? s.getPropertyValue(name).trim() || fallback : fallback;
  return {
    grid: v("--chart-grid", "#e7dec0"),
    axis: v("--chart-axis", "#8d8060"),
    line: v("--chart-line", "#191609"),
    bar: v("--chart-bar", "#8d8060"),
    highlight: v("--chart-highlight", "#e2c53f"),
    gold: v("--chart-gold", "#c89b26"),
    tooltipBorder: v("--chart-tooltip-border", "#211c10"),
    tooltipShadow: v("--chart-tooltip-shadow", "rgba(18, 16, 6, 0.18)"),
    polar: v("--chart-polar", "#4e452e"),
    palette: v("--chart-palette", "#e2c53f, #191609, #d0a62e, #8d8060, #c89b26, #5f563f, #b3a67e, #dfbc3d")
      .split(",")
      .map((x) => x.trim()),
  };
}

/** Reads the chart palette from CSS variables and stays in sync with the theme. */
export function useChartTheme(): ChartColors {
  const [colors, setColors] = useState<ChartColors>(readChartColors);

  useEffect(() => {
    const read = () => setColors(readChartColors());
    const observer =
      typeof MutationObserver === "undefined"
        ? null
        : new MutationObserver(read);
    observer?.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    window.addEventListener("themechange", read);
    return () => {
      observer?.disconnect();
      window.removeEventListener("themechange", read);
    };
  }, []);

  return colors;
}

function ChartTooltip() {
  const c = useChartTheme();
  return (
    <Tooltip
      contentStyle={{
        fontSize: 12,
        borderRadius: 8,
        border: `1.5px solid ${c.tooltipBorder}`,
        boxShadow: `3px 3px 0 ${c.tooltipShadow}`,
        padding: "8px 10px",
        background: "var(--color-stone-100)",
        color: "var(--color-stone-800)",
      }}
    />
  );
}

export interface VolumeGroup {
  label: string;
  data: { week: string; volume: number }[];
}

export function VolumeChart({ weeks, groups }: { weeks: string[]; groups: VolumeGroup[] }) {
  const c = useChartTheme();
  const data = weeks.map((week, i) => {
    const row: Record<string, string | number> = { week: week.slice(5) };
    for (const g of groups) row[g.label] = g.data[i]?.volume ?? 0;
    return row;
  });
  return (
    <ResponsiveContainer width="100%" height={280}>
      <BarChart data={data} margin={{ top: 4, right: 8, left: -12, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke={c.grid} vertical={false} />
        <XAxis dataKey="week" tick={{ fontSize: 11, fill: c.axis }} tickLine={false} axisLine={{ stroke: c.grid }} />
        <YAxis tick={{ fontSize: 11, fill: c.axis }} tickLine={false} axisLine={false} />
        <ChartTooltip />
        <Legend wrapperStyle={{ fontSize: 12 }} iconSize={8} />
        {groups.map((g, i) => (
          <Bar
            key={g.label}
            dataKey={g.label}
            stackId="v"
            fill={c.palette[i % c.palette.length]}
            radius={i === groups.length - 1 ? [4, 4, 0, 0] : [0, 0, 0, 0]}
            maxBarSize={34}
          />
        ))}
      </BarChart>
    </ResponsiveContainer>
  );
}

export function BodyWeightChart({
  points,
}: {
  points: { date: string; weightKg: number; rollingAvg: number | null }[];
}) {
  const c = useChartTheme();
  const data = points.map((p) => ({ date: p.date.slice(5), weight: p.weightKg, avg: p.rollingAvg }));
  return (
    <ResponsiveContainer width="100%" height={280}>
      <LineChart data={data} margin={{ top: 4, right: 8, left: -12, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke={c.grid} vertical={false} />
        <XAxis dataKey="date" tick={{ fontSize: 11, fill: c.axis }} tickLine={false} axisLine={{ stroke: c.grid }} minTickGap={24} />
        <YAxis tick={{ fontSize: 11, fill: c.axis }} tickLine={false} axisLine={false} domain={["auto", "auto"]} />
        <ChartTooltip />
        <Legend wrapperStyle={{ fontSize: 12 }} iconSize={8} />
        <Line type="monotone" dataKey="weight" name="Body weight (kg)" stroke={c.bar} strokeWidth={1.5} dot={false} />
        <Line
          type="monotone"
          dataKey="avg"
          name="7-day rolling avg"
          stroke={c.highlight}
          strokeWidth={2.5}
          dot={false}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function NutritionChart({
  points,
}: {
  points: { week: string; calories: number; protein: number }[];
}) {
  const c = useChartTheme();
  const data = points.map((p) => ({ week: p.week.slice(5), calories: p.calories, protein: p.protein }));
  return (
    <ResponsiveContainer width="100%" height={280}>
      <ComposedChart data={data} margin={{ top: 4, right: 8, left: -12, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke={c.grid} vertical={false} />
        <XAxis dataKey="week" tick={{ fontSize: 11, fill: c.axis }} tickLine={false} axisLine={{ stroke: c.grid }} />
        <YAxis yAxisId="kcal" tick={{ fontSize: 11, fill: c.axis }} tickLine={false} axisLine={false} />
        <YAxis yAxisId="g" orientation="right" tick={{ fontSize: 11, fill: c.axis }} tickLine={false} axisLine={false} />
        <ChartTooltip />
        <Legend wrapperStyle={{ fontSize: 12 }} iconSize={8} />
        <Bar yAxisId="kcal" dataKey="calories" name="Calories" fill={c.bar} radius={[4, 4, 0, 0]} maxBarSize={28} />
        <Line yAxisId="g" type="monotone" dataKey="protein" name="Protein (g)" stroke={c.highlight} strokeWidth={2.5} dot={false} />
      </ComposedChart>
    </ResponsiveContainer>
  );
}

export function RecoveryRadar({ points }: { points: { metric: string; value: number }[] }) {
  const c = useChartTheme();
  if (points.length === 0) return null;
  return (
    <ResponsiveContainer width="100%" height={280}>
      <RadarChart data={points} outerRadius="70%">
        <PolarGrid stroke={c.grid} />
        <PolarAngleAxis dataKey="metric" tick={{ fontSize: 11, fill: c.polar }} />
        <Radar dataKey="value" name="Average (1–10)" stroke={c.line} fill={c.highlight} fillOpacity={0.35} strokeWidth={2} />
        <ChartTooltip />
      </RadarChart>
    </ResponsiveContainer>
  );
}

export function MeasurementsChart({
  points,
}: {
  points: { date: string; waistCm: number | null; bodyFatPct: number | null }[];
}) {
  const c = useChartTheme();
  const data = points.map((p) => ({ date: p.date.slice(5), waist: p.waistCm, bodyFat: p.bodyFatPct }));
  return (
    <ResponsiveContainer width="100%" height={280}>
      <LineChart data={data} margin={{ top: 4, right: 8, left: -12, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke={c.grid} vertical={false} />
        <XAxis dataKey="date" tick={{ fontSize: 11, fill: c.axis }} tickLine={false} axisLine={{ stroke: c.grid }} minTickGap={24} />
        <YAxis tick={{ fontSize: 11, fill: c.axis }} tickLine={false} axisLine={false} />
        <ChartTooltip />
        <Legend wrapperStyle={{ fontSize: 12 }} iconSize={8} />
        <Line type="monotone" dataKey="waist" name="Waist (cm)" stroke={c.highlight} strokeWidth={2.5} dot={false} />
        <Line type="monotone" dataKey="bodyFat" name="Body fat (%)" stroke={c.gold} strokeWidth={2.5} dot={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function ProgressionChart({ points }: { points: { date: string; e1rm: number }[] }) {
  const c = useChartTheme();
  const data = points.map((p) => ({ date: p.date.slice(5), e1rm: p.e1rm }));
  return (
    <ResponsiveContainer width="100%" height={240}>
      <LineChart data={data} margin={{ top: 4, right: 8, left: -12, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke={c.grid} vertical={false} />
        <XAxis dataKey="date" tick={{ fontSize: 11, fill: c.axis }} tickLine={false} axisLine={{ stroke: c.grid }} minTickGap={20} />
        <YAxis tick={{ fontSize: 11, fill: c.axis }} tickLine={false} axisLine={false} domain={["auto", "auto"]} />
        <ChartTooltip />
        <Line type="monotone" dataKey="e1rm" name="Best estimated 1RM (kg)" stroke={c.highlight} strokeWidth={2.5} dot={{ r: 3, fill: c.highlight, stroke: c.line, strokeWidth: 1.5 }} />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function SleepChart({ points }: { points: { date: string; hours: number }[] }) {
  const c = useChartTheme();
  const data = [...points].reverse().map((p) => ({ date: p.date.slice(5), hours: p.hours }));
  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={data} margin={{ top: 4, right: 8, left: -12, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke={c.grid} vertical={false} />
        <XAxis dataKey="date" tick={{ fontSize: 11, fill: c.axis }} tickLine={false} axisLine={{ stroke: c.grid }} minTickGap={16} />
        <YAxis tick={{ fontSize: 11, fill: c.axis }} tickLine={false} axisLine={false} domain={[0, 12]} />
        <ChartTooltip />
        <Bar dataKey="hours" name="Hours" fill={c.highlight} radius={[4, 4, 0, 0]} maxBarSize={22} />
      </BarChart>
    </ResponsiveContainer>
  );
}
