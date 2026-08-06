import { cn } from "@/lib/utils";

/**
 * Tiny CSS-built 3D equipment illustrations shown next to each movement on
 * the Today tab. Same visual language as the hero dumbbell: warm gradients,
 * hard black outlines, offset drop shadows, butter plates that pop in dark
 * mode.
 */

export type ExerciseArtType =
  | "dumbbell"
  | "barbell"
  | "kettlebell"
  | "plate"
  | "cable"
  | "bodyweight";

const PLATE = "bg-[radial-gradient(circle_at_32%_30%,#fbf3d0,#e8ce63_55%,#c89b26)]";
const PLATE_DEEP = "bg-[radial-gradient(circle_at_32%_30%,#d0a62e,#a37d1c_60%,#7a5c12)]";
const BAR = "bg-gradient-to-b from-stone-100 via-stone-300 to-stone-400";
const SHADOW = "shadow-[1px_1px_0_rgba(18,16,6,0.45)] dark:shadow-[1px_1px_0_rgba(226,197,63,0.2)]";
const SHADOW_SM = "shadow-[1px_1px_0_rgba(18,16,6,0.35)] dark:shadow-[1px_1px_0_rgba(226,197,63,0.16)]";

/** Map an exercise name to the equipment art that best represents it. */
export function exerciseArtType(name: string): ExerciseArtType {
  const n = name.toLowerCase();
  if (n.includes("kettlebell")) return "kettlebell";
  if (n.includes("bodyweight")) return "bodyweight";
  if (
    /barbell|bench press|back squat|front squat|squat|deadlift|good ?morning|military press|overhead press|floor press|hip thrust|glute bridge|t-?bar/.test(n)
  )
    return "barbell";
  // Cable/machine BEFORE dumbbell: "Cable Fly", "Cable Curl", "Pec Deck Fly",
  // "Machine Curl" etc. contain fly/curl/raise but are cable movements.
  if (
    /cable|lat pulldown|pulldown|pull-?down|pec ?dec|machine|leg press|leg extension|leg curl|seated row|face pull|pushdown|tricep pushdown/.test(n)
  )
    return "cable";
  if (/plate|stack/.test(n)) return "plate";
  if (/dumbbell|\bdb\b|incline|fly|curl|raise|reverse ?fly/.test(n)) return "dumbbell";
  if (
    /push-?up|pull-?up|chin-?up|plank|dip|sit-?up|crunch|lunge|burpee|mountain climber|bodyweight|wall sit|superman|bird dog|glute kickback|bridge/.test(n)
  )
    return "bodyweight";
  return "dumbbell";
}

function PlateMini({
  className,
  tone = "main",
  size = "size-[18px]",
}: {
  className?: string;
  tone?: "main" | "deep";
  size?: string;
}) {
  return (
    <div
      className={cn(
        "absolute rounded-full border-2 border-stone-900",
        size,
        tone === "main" ? cn(PLATE, SHADOW) : cn(PLATE_DEEP, SHADOW_SM),
        className,
      )}
    >
      <span className="absolute left-1/2 top-1/2 size-[5px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-stone-900 bg-stone-600" />
    </div>
  );
}

function DumbbellArt() {
  return (
    <div className="relative size-10" aria-hidden>
      <div className={cn("absolute left-1/2 top-1/2 h-[7px] w-9 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-stone-900", BAR)} />
      {/* left plates */}
      <PlateMini className="left-[1px] top-1/2 -translate-y-1/2 translate-x-[2px] translate-y-[2px]" tone="deep" />
      <PlateMini className="left-[1px] top-1/2 -translate-y-1/2" />
      <PlateMini className="left-[8px] top-1/2 -translate-y-1/2 translate-x-[2px] translate-y-[2px]" tone="deep" />
      <PlateMini className="left-[8px] top-1/2 -translate-y-1/2" />
      {/* right plates */}
      <PlateMini className="right-[1px] top-1/2 -translate-y-1/2 -translate-x-[2px] translate-y-[2px]" tone="deep" />
      <PlateMini className="right-[1px] top-1/2 -translate-y-1/2" />
      <PlateMini className="right-[8px] top-1/2 -translate-y-1/2 -translate-x-[2px] translate-y-[2px]" tone="deep" />
      <PlateMini className="right-[8px] top-1/2 -translate-y-1/2" />
    </div>
  );
}

function BarbellArt() {
  return (
    <div className="relative size-10" aria-hidden>
      <div className="absolute left-1/2 top-1/2 h-2 w-10 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-stone-900 bg-gradient-to-b from-stone-100 via-stone-300 to-stone-500" />
      <PlateMini className="left-0 top-1/2 -translate-y-1/2 translate-x-[2px] translate-y-[2px]" tone="deep" size="size-[20px]" />
      <PlateMini className="left-0 top-1/2 -translate-y-1/2" size="size-[20px]" />
      <PlateMini className="left-[9px] top-1/2 -translate-y-1/2 translate-x-[2px] translate-y-[2px]" tone="deep" size="size-[20px]" />
      <PlateMini className="left-[9px] top-1/2 -translate-y-1/2" size="size-[20px]" />
      <PlateMini className="right-0 top-1/2 -translate-y-1/2 -translate-x-[2px] translate-y-[2px]" tone="deep" size="size-[20px]" />
      <PlateMini className="right-0 top-1/2 -translate-y-1/2" size="size-[20px]" />
      <PlateMini className="right-[9px] top-1/2 -translate-y-1/2 -translate-x-[2px] translate-y-[2px]" tone="deep" size="size-[20px]" />
      <PlateMini className="right-[9px] top-1/2 -translate-y-1/2" size="size-[20px]" />
    </div>
  );
}

function KettlebellArt() {
  return (
    <div className="relative size-10" aria-hidden>
      {/* handle — U arc tucked behind the body */}
      <div className="absolute left-1/2 top-[5px] h-[15px] w-[15px] -translate-x-1/2 rounded-full border-2 border-stone-900 [border-bottom-color:transparent]" />
      {/* body — squashed bulb */}
      <div
        className={cn(
          "absolute left-1/2 top-1/2 size-[26px] -translate-x-1/2 -translate-y-1/2 rounded-[50%/58%_58%_42%_42%] border-2 border-stone-900",
          PLATE,
          SHADOW,
        )}
      />
      {/* flat bottom sheen */}
      <span className="absolute left-1/2 top-[71%] h-[3px] w-[10px] -translate-x-1/2 rounded-full bg-stone-900/15" />
    </div>
  );
}

function PlateStackArt() {
  return (
    <div className="relative size-10" aria-hidden>
      <div
        className={cn(
          "absolute left-1/2 top-1/2 h-[10px] w-8 -translate-x-1/2 -translate-y-1/2 rounded-md border-2 border-stone-900 bg-gradient-to-b from-teal-200 to-teal-400",
          SHADOW,
        )}
      />
      <div
        className={cn(
          "absolute left-1/2 top-1/2 h-[10px] w-6 -translate-x-1/2 -translate-y-[calc(50%+12px)] rounded-md border-2 border-stone-900 bg-gradient-to-b from-teal-100 to-teal-300",
          SHADOW_SM,
        )}
      />
      <div
        className={cn(
          "absolute left-1/2 top-1/2 h-[10px] w-4 -translate-x-1/2 -translate-y-[calc(50%+24px)] rounded-md border-2 border-stone-900 bg-gradient-to-b from-teal-50 to-teal-200",
          SHADOW_SM,
        )}
      />
      <span className="absolute left-1/2 top-1/2 size-[5px] -translate-x-1/2 -translate-y-[calc(50%+6px)] rounded-full border border-stone-900 bg-stone-600" />
    </div>
  );
}

function CableArt() {
  return (
    <div className="relative size-10" aria-hidden>
      {/* weight column */}
      <div className="absolute right-[2px] top-1/2 h-9 w-[7px] -translate-y-1/2 rounded-md border-2 border-stone-900 bg-gradient-to-b from-stone-200 to-stone-500 shadow-[1px_1px_0_rgba(18,16,6,0.4)] dark:shadow-[1px_1px_0_rgba(226,197,63,0.18)]" />
      {/* pulley */}
      <span className="absolute right-[1px] top-[5px] size-[10px] rounded-full border-2 border-stone-900 bg-stone-300" />
      {/* handle */}
      <span
        className={cn(
          "absolute left-0 top-[3px] size-[10px] rounded-full border-2 border-stone-900",
          PLATE,
          SHADOW_SM,
        )}
      />
      {/* cable line */}
      <div className="absolute left-[9px] top-[7px] h-[3px] w-[19px] origin-left rotate-[26deg] rounded-full bg-stone-500 shadow-[1px_1px_0_rgba(18,16,6,0.35)]" />
    </div>
  );
}

function BodyweightArt() {
  return (
    <div className="relative size-10" aria-hidden>
      {/* head */}
      <span
        className={cn(
          "absolute left-[4px] top-[10px] size-[11px] rounded-full border-2 border-stone-900",
          PLATE,
          SHADOW_SM,
        )}
      />
      {/* torso/body — plank angled down to the feet */}
      <div className="absolute left-[3px] top-[25px] h-[7px] w-[26px] origin-left rotate-[18deg] rounded-full border-2 border-stone-900 bg-gradient-to-b from-stone-100 to-stone-400 shadow-[1px_1px_0_rgba(18,16,6,0.4)] dark:shadow-[1px_1px_0_rgba(226,197,63,0.18)]" />
      {/* feet */}
      <span className="absolute right-[3px] bottom-[6px] size-[7px] rounded-full border-2 border-stone-900 bg-gradient-to-b from-stone-300 to-stone-500" />
    </div>
  );
}

export function ExerciseArt({
  name,
  className,
  dimmed = false,
}: {
  name: string;
  className?: string;
  dimmed?: boolean;
}) {
  const type = exerciseArtType(name);
  return (
    <span
      className={cn(
        "block transition-[opacity,filter] duration-200",
        dimmed && "opacity-40 saturate-[0.35]",
        className,
      )}
      aria-hidden
    >
      {type === "barbell" ? (
        <BarbellArt />
      ) : type === "kettlebell" ? (
        <KettlebellArt />
      ) : type === "plate" ? (
        <PlateStackArt />
      ) : type === "cable" ? (
        <CableArt />
      ) : type === "bodyweight" ? (
        <BodyweightArt />
      ) : (
        <DumbbellArt />
      )}
    </span>
  );
}
