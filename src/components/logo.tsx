import { cn } from "@/lib/utils";

/** 3D tile brand mark — butter gradient tile with a hard black edge. */
export function Logo3D({ size = "md", className }: { size?: "sm" | "md" | "lg"; className?: string }) {
  const sizes = {
    sm: "size-7 rounded-lg text-xs",
    md: "size-8 rounded-[0.625rem] text-sm",
    lg: "size-10 rounded-xl text-base",
  };
  return (
    <span
      className={cn(
        "logo-3d select-none font-bold text-stone-900",
        sizes[size],
        className,
      )}
      aria-hidden
    >
      H
    </span>
  );
}

/**
 * CSS-built 3D dumbbell — a bar with stacked "coin" plates, hard black
 * outlines and offset shadows, floating gently. Purely decorative.
 */
export function Dumbbell3D({ className }: { className?: string }) {
  return (
    <div className={cn("relative h-36 w-72 select-none", className)} aria-hidden>
      {/* Ground shadow */}
      <div className="absolute bottom-1 left-1/2 h-3 w-44 -translate-x-1/2 rounded-full bg-stone-900/20 blur-sm" />

      {/* Bar — stays light metallic in both themes so it reads on dark */}
      <div className="absolute left-1/2 top-1/2 h-4 w-52 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-stone-900 bg-gradient-to-b from-stone-100 via-stone-300 to-stone-400" />

      {/* Left plates (back to front for depth) */}
      <Plate className="absolute left-6 top-1/2 -translate-y-1/2 translate-x-1 translate-y-1" tone="deep" />
      <Plate className="absolute left-6 top-1/2 -translate-y-1/2" tone="main" />
      <Plate className="absolute left-16 top-1/2 -translate-y-1/2 translate-x-1 translate-y-1" tone="deep" />
      <Plate className="absolute left-16 top-1/2 -translate-y-1/2" tone="main" />

      {/* Right plates */}
      <Plate className="absolute right-6 top-1/2 -translate-y-1/2 translate-x-1 translate-y-1" tone="deep" />
      <Plate className="absolute right-6 top-1/2 -translate-y-1/2" tone="main" />
      <Plate className="absolute right-16 top-1/2 -translate-y-1/2 translate-x-1 translate-y-1" tone="deep" />
      <Plate className="absolute right-16 top-1/2 -translate-y-1/2" tone="main" />
    </div>
  );
}

function Plate({
  className,
  tone = "main",
}: {
  className?: string;
  tone?: "main" | "deep";
}) {
  return (
    <div
      className={cn(
        "size-16 rounded-full border-2 border-stone-900",
        tone === "main"
          ? "bg-[radial-gradient(circle_at_32%_30%,#fbf3d0,#e8ce63_55%,#c89b26)] shadow-[3px_4px_0_rgba(18,16,6,0.9)]"
          : "bg-[radial-gradient(circle_at_32%_30%,#d0a62e,#a37d1c_60%,#7a5c12)] shadow-[2px_3px_0_rgba(18,16,6,0.7)]",
        className,
      )}
    >
      {/* Center bore */}
      <div className="absolute left-1/2 top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-stone-900 bg-stone-700" />
    </div>
  );
}

/** Sparse floating decor — soft butter shapes + one black-outlined tile. */
export function Decor({
  className,
  count = 4,
}: {
  className?: string;
  count?: number;
}) {
  const shapes = [
    <span
      key="a"
      className="absolute left-[6%] top-[12%] size-8 rounded-lg bg-teal-300/60 dark:bg-teal-500/25 animate-float-y-sm"
    />,
    <span
      key="b"
      className="absolute right-[8%] top-[8%] size-5 rounded-full bg-teal-200/70 dark:bg-teal-600/20 animate-float-y"
      style={{ animationDelay: "-2s" }}
    />,
    <span
      key="c"
      className="absolute left-[14%] bottom-[18%] size-4 rounded-full bg-stone-900/10 dark:bg-teal-500/25 animate-float-y"
      style={{ animationDelay: "-4s" }}
    />,
    <span
      key="d"
      className="absolute right-[16%] bottom-[22%] size-7 rotate-45 rounded-md border-2 border-stone-900/70 bg-teal-100/80 dark:border-teal-600/50 dark:bg-teal-500/20 animate-float-y-sm"
      style={{ animationDelay: "-3s" }}
    />,
  ];
  return (
    <div
      className={cn("pointer-events-none absolute inset-0 -z-10 overflow-hidden", className)}
      aria-hidden
    >
      {shapes.slice(0, count)}
    </div>
  );
}
