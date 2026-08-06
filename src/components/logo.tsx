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
