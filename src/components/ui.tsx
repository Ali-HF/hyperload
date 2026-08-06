"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { Loader2 } from "lucide-react";

// --- Button ----------------------------------------------------------

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  className,
  children,
  disabled,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: "sm" | "md" | "lg";
  loading?: boolean;
}) {
  const variants: Record<ButtonVariant, string> = {
    primary:
      "bg-teal-700 text-white hover:bg-teal-800 active:bg-teal-900 [--press-color:rgba(11,10,4,0.55)]",
    secondary:
      "bg-white text-stone-800 border border-stone-300 hover:bg-stone-50 [--press-color:rgba(215,201,163,0.6)]",
    ghost: "bg-transparent text-stone-600 hover:bg-stone-100 hover:text-stone-900 border border-transparent",
    danger: "bg-white text-red-700 border border-red-200 hover:bg-red-50 [--press-color:rgba(254,226,226,0.6)]",
  };
  const sizes = {
    sm: "h-8 px-3 text-xs",
    md: "h-10 px-4 text-sm",
    lg: "h-11 px-5 text-sm",
  };
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-lg font-medium",
        "disabled:cursor-not-allowed disabled:opacity-50",
        variant !== "ghost" && "press-3d",
        variants[variant],
        sizes[size],
        className,
      )}
      disabled={disabled || loading}
      {...props}
    >
      {loading && <Loader2 className="size-4 animate-spin" />}
      {children}
    </button>
  );
}

// --- Card ------------------------------------------------------------

export function Card({
  title,
  subtitle,
  action,
  className,
  bodyClassName,
  children,
}: {
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
  bodyClassName?: string;
  children: React.ReactNode;
}) {
  return (
    <section className={cn("card-3d rounded-xl bg-white", className)}>
      {(title || action) && (
        <header className="flex flex-wrap items-start justify-between gap-3 border-b border-stone-200/70 px-5 py-4">
          <div>
            {title && <h2 className="text-sm font-semibold tracking-tight text-stone-900">{title}</h2>}
            {subtitle && <p className="mt-0.5 text-xs text-stone-500">{subtitle}</p>}
          </div>
          {action}
        </header>
      )}
      <div className={cn("p-5", bodyClassName)}>{children}</div>
    </section>
  );
}

// --- Form fields -----------------------------------------------------

export function Field({
  label,
  hint,
  error,
  children,
  className,
}: {
  label?: React.ReactNode;
  hint?: React.ReactNode;
  error?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={cn("block", className)}>
      {label && (
        <span className="mb-1.5 flex items-baseline justify-between text-xs font-medium text-stone-700">
          {label}
          {hint && <span className="font-normal text-stone-400">{hint}</span>}
        </span>
      )}
      {children}
      {error && <span className="mt-1 block text-xs text-red-600">{error}</span>}
    </label>
  );
}

const inputClass =
  "w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:border-stone-900 focus:outline-none disabled:bg-stone-50 disabled:text-stone-500";

export function Input({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(inputClass, className)} {...props} />;
}

export function Textarea({ className, ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn(inputClass, "min-h-20 resize-y", className)} {...props} />;
}

export function Select({ className, children, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={cn(inputClass, "appearance-none pr-8", className)} {...props}>
      {children}
    </select>
  );
}

// --- Slider ----------------------------------------------------------

export function Slider({
  label,
  min = 1,
  max = 10,
  step = 1,
  value,
  onChange,
  invert = false,
  hint,
}: {
  label: string;
  min?: number;
  max?: number;
  step?: number;
  value: number | null;
  onChange: (v: number) => void;
  invert?: boolean;
  hint?: string;
}) {
  const display = value ?? Math.round((min + max) / 2);
  const annotation =
    hint ??
    (invert
      ? display <= 3
        ? "Low"
        : display <= 6
          ? "Moderate"
          : "High"
      : display <= 3
        ? "Low"
        : display <= 6
          ? "Moderate"
          : "High");
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between">
        <span className="text-xs font-medium text-stone-700">{label}</span>
        <span className="text-xs text-stone-500">
          {value === null ? "Not logged" : `${display} — ${annotation}`}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={display}
        onChange={(e) => onChange(Number(e.target.value))}
        aria-label={label}
      />
    </div>
  );
}

// --- Stat (3D tile with subtle mouse tilt) ----------------------------

export function Stat({
  label,
  value,
  sub,
  className,
}: {
  label: string;
  value: React.ReactNode;
  sub?: React.ReactNode;
  className?: string;
}) {
  const ref = React.useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = React.useState({ x: 0, y: 0 });
  const reduceMotion = React.useRef(false);
  const pending = React.useRef<{ x: number; y: number } | null>(null);
  const rafRef = React.useRef<number | null>(null);

  // Respect prefers-reduced-motion (inline styles bypass the CSS guard).
  React.useEffect(() => {
    if (typeof window !== "undefined" && window.matchMedia) {
      reduceMotion.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    }
    return () => {
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  function onMove(e: React.MouseEvent<HTMLDivElement>) {
    if (reduceMotion.current) return;
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    pending.current = {
      x: ((e.clientX - r.left) / r.width - 0.5) * 9,
      y: ((e.clientY - r.top) / r.height - 0.5) * -7,
    };
    if (rafRef.current != null) return; // at most one update per frame
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null;
      const p = pending.current;
      if (p) setTilt({ x: p.y, y: p.x });
    });
  }

  return (
    <div
      ref={ref}
      onMouseMove={onMove}
      onMouseLeave={() => setTilt({ x: 0, y: 0 })}
      style={{
        transform: `perspective(600px) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
        transition: "transform 100ms ease-out",
      }}
      className={cn("card-3d-strong rounded-xl bg-white px-4 py-3.5", className)}
    >
      <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">{label}</p>
      <p className="mt-1 text-xl font-bold tracking-tight text-stone-900 tabular-nums">{value}</p>
      {sub && <p className="mt-0.5 text-xs text-stone-400">{sub}</p>}
    </div>
  );
}

// --- Badge -----------------------------------------------------------

export function Badge({
  tone = "neutral",
  children,
  className,
}: {
  tone?: "neutral" | "teal" | "amber" | "red" | "blue";
  children: React.ReactNode;
  className?: string;
}) {
  const tones = {
    neutral: "bg-stone-100 text-stone-700 border border-stone-200",
    teal: "bg-teal-50 text-teal-800 border border-teal-200",
    amber: "bg-amber-50 text-amber-700 border border-amber-200",
    red: "bg-red-50 text-red-700 border border-red-200",
    blue: "bg-sky-50 text-sky-700 border border-sky-200",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

// --- Misc ------------------------------------------------------------

export function SectionHeader({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-stone-900">{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-sm text-stone-500">{description}</p>}
      </div>
      {children}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  body,
  action,
}: {
  icon?: React.ReactNode;
  title: string;
  body?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-stone-300 bg-stone-50/60 px-6 py-10 text-center">
      {icon && <div className="text-stone-400">{icon}</div>}
      <p className="text-sm font-medium text-stone-700">{title}</p>
      {body && <p className="max-w-sm text-xs leading-5 text-stone-500">{body}</p>}
      {action}
    </div>
  );
}

export function Alert({
  tone = "neutral",
  children,
  className,
}: {
  tone?: "neutral" | "teal" | "amber" | "red";
  children: React.ReactNode;
  className?: string;
}) {
  const tones = {
    neutral: "border-stone-200 bg-stone-50 text-stone-700",
    teal: "border-teal-300 bg-teal-50 text-teal-900",
    amber: "border-amber-200 bg-amber-50 text-amber-800",
    red: "border-red-200 bg-red-50 text-red-800",
  };
  return (
    <div className={cn("rounded-lg border px-3.5 py-3 text-sm leading-6", tones[tone], className)}>
      {children}
    </div>
  );
}

export function Divider({ className }: { className?: string }) {
  return <hr className={cn("my-6 border-t border-stone-200", className)} />;
}
