"use client";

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

// Warm butter + black palette — clean contrast, nothing neon.
export const PALETTE = [
  "#e2c53f", // butter
  "#191609", // warm black
  "#d0a62e", // deep gold
  "#8d8060", // sand
  "#c89b26", // honey
  "#5f563f", // olive
  "#b3a67e", // pale sand
  "#dfbc3d", // marigold
];

const AXIS_TICK = { fontSize: 11, fill: "#8d8060" };
const TOOLTIP_STYLE = {
  fontSize: 12,
  borderRadius: 8,
  border: "1.5px solid #211c10",
  boxShadow: "3px 3px 0 rgba(18, 16, 6, 0.18)",
  padding: "8px 10px",
};

const GRID = "#e7dec0";
const LINE = "#191609";
const BAR = "#8d8060";
const HIGHLIGHT = "#e2c53f";
const GOLD = "#c89b26";

function ChartTooltip() {
  return <Tooltip contentStyle={TOOLTIP_STYLE} />;
}

export interface VolumeGroup {
  label: string;
  data: { week: string; volume: number }[];
}

export function VolumeChart({ weeks, groups }: { weeks: string[]; groups: VolumeGroup[] }) {
  const data = weeks.map((week, i) => {
    const row: Record<string, string | number> = { week: week.slice(5) };
    for (const g of groups) row[g.label] = g.data[i]?.volume ?? 0;
    return row;
  });
  return (
    <ResponsiveContainer width="100%" height={280}>
      <BarChart data={data} margin={{ top: 4, right: 8, left: -12, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke={GRID} vertical={false} />
        <XAxis dataKey="week" tick={AXIS_TICK} tickLine={false} axisLine={{ stroke: GRID }} />
        <YAxis tick={AXIS_TICK} tickLine={false} axisLine={false} />
        <ChartTooltip />
        <Legend wrapperStyle={{ fontSize: 12 }} iconSize={8} />
        {groups.map((g, i) => (
          <Bar
            key={g.label}
            dataKey={g.label}
            stackId="v"
            fill={PALETTE[i % PALETTE.length]}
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
  const data = points.map((p) => ({ date: p.date.slice(5), weight: p.weightKg, avg: p.rollingAvg }));
  return (
    <ResponsiveContainer width="100%" height={280}>
      <LineChart data={data} margin={{ top: 4, right: 8, left: -12, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke={GRID} vertical={false} />
        <XAxis dataKey="date" tick={AXIS_TICK} tickLine={false} axisLine={{ stroke: GRID }} minTickGap={24} />
        <YAxis tick={AXIS_TICK} tickLine={false} axisLine={false} domain={["auto", "auto"]} />
        <ChartTooltip />
        <Legend wrapperStyle={{ fontSize: 12 }} iconSize={8} />
        <Line type="monotone" dataKey="weight" name="Body weight (kg)" stroke={BAR} strokeWidth={1.5} dot={false} />
        <Line
          type="monotone"
          dataKey="avg"
          name="7-day rolling avg"
          stroke={HIGHLIGHT}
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
  const data = points.map((p) => ({ week: p.week.slice(5), calories: p.calories, protein: p.protein }));
  return (
    <ResponsiveContainer width="100%" height={280}>
      <ComposedChart data={data} margin={{ top: 4, right: 8, left: -12, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke={GRID} vertical={false} />
        <XAxis dataKey="week" tick={AXIS_TICK} tickLine={false} axisLine={{ stroke: GRID }} />
        <YAxis yAxisId="kcal" tick={AXIS_TICK} tickLine={false} axisLine={false} />
        <YAxis yAxisId="g" orientation="right" tick={AXIS_TICK} tickLine={false} axisLine={false} />
        <ChartTooltip />
        <Legend wrapperStyle={{ fontSize: 12 }} iconSize={8} />
        <Bar yAxisId="kcal" dataKey="calories" name="Calories" fill={BAR} radius={[4, 4, 0, 0]} maxBarSize={28} />
        <Line yAxisId="g" type="monotone" dataKey="protein" name="Protein (g)" stroke={HIGHLIGHT} strokeWidth={2.5} dot={false} />
      </ComposedChart>
    </ResponsiveContainer>
  );
}

export function RecoveryRadar({ points }: { points: { metric: string; value: number }[] }) {
  if (points.length === 0) return null;
  return (
    <ResponsiveContainer width="100%" height={280}>
      <RadarChart data={points} outerRadius="70%">
        <PolarGrid stroke={GRID} />
        <PolarAngleAxis dataKey="metric" tick={{ fontSize: 11, fill: "#4e452e" }} />
        <Radar dataKey="value" name="Average (1–10)" stroke={LINE} fill={HIGHLIGHT} fillOpacity={0.35} strokeWidth={2} />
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
  const data = points.map((p) => ({ date: p.date.slice(5), waist: p.waistCm, bodyFat: p.bodyFatPct }));
  return (
    <ResponsiveContainer width="100%" height={280}>
      <LineChart data={data} margin={{ top: 4, right: 8, left: -12, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke={GRID} vertical={false} />
        <XAxis dataKey="date" tick={AXIS_TICK} tickLine={false} axisLine={{ stroke: GRID }} minTickGap={24} />
        <YAxis tick={AXIS_TICK} tickLine={false} axisLine={false} />
        <ChartTooltip />
        <Legend wrapperStyle={{ fontSize: 12 }} iconSize={8} />
        <Line type="monotone" dataKey="waist" name="Waist (cm)" stroke={HIGHLIGHT} strokeWidth={2.5} dot={false} />
        <Line type="monotone" dataKey="bodyFat" name="Body fat (%)" stroke={GOLD} strokeWidth={2.5} dot={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function ProgressionChart({ points }: { points: { date: string; e1rm: number }[] }) {
  const data = points.map((p) => ({ date: p.date.slice(5), e1rm: p.e1rm }));
  return (
    <ResponsiveContainer width="100%" height={240}>
      <LineChart data={data} margin={{ top: 4, right: 8, left: -12, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke={GRID} vertical={false} />
        <XAxis dataKey="date" tick={AXIS_TICK} tickLine={false} axisLine={{ stroke: GRID }} minTickGap={20} />
        <YAxis tick={AXIS_TICK} tickLine={false} axisLine={false} domain={["auto", "auto"]} />
        <ChartTooltip />
        <Line type="monotone" dataKey="e1rm" name="Best estimated 1RM (kg)" stroke={HIGHLIGHT} strokeWidth={2.5} dot={{ r: 3, fill: HIGHLIGHT, stroke: LINE, strokeWidth: 1.5 }} />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function SleepChart({ points }: { points: { date: string; hours: number }[] }) {
  const data = [...points].reverse().map((p) => ({ date: p.date.slice(5), hours: p.hours }));
  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={data} margin={{ top: 4, right: 8, left: -12, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke={GRID} vertical={false} />
        <XAxis dataKey="date" tick={AXIS_TICK} tickLine={false} axisLine={{ stroke: GRID }} minTickGap={16} />
        <YAxis tick={AXIS_TICK} tickLine={false} axisLine={false} domain={[0, 12]} />
        <ChartTooltip />
        <Bar dataKey="hours" name="Hours" fill={HIGHLIGHT} radius={[4, 4, 0, 0]} maxBarSize={22} />
      </BarChart>
    </ResponsiveContainer>
  );
}
