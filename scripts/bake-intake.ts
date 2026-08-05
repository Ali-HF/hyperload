/**
 * Bake a completed coach intake into the app.
 *
 * Creates/updates the user's profile, deactivates old plans, and writes:
 *  - an ACTIVE 4-day Upper/Lower split (athlete's own exercises, machine-only
 *    legs, no spinal loading, weights scaled from their logged lifts), and
 *  - a nutrition plan built around their actual diet (desi, low budget).
 *
 * Usage: DATABASE_URL=<conn> npx tsx scripts/bake-intake.ts [email]
 */
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const EMAIL = process.argv[2] ?? "smoke@test.dev";

type ExSpec = {
  name: string;
  muscleGroup: string;
  sets: number;
  reps: string;
  rpe: number;
  restSec: number;
  note?: string;
};

const DAYS: { name: string; focus: string; exercises: ExSpec[] }[] = [
  {
    name: "Upper A",
    focus: "Chest · Shoulders · Triceps",
    exercises: [
      { name: "Dumbbell Incline Bench Press", muscleGroup: "Chest", sets: 4, reps: "8-10", rpe: 8, restSec: 120, note: "your staple — slight incline, control the negative" },
      { name: "Chest Fly", muscleGroup: "Chest", sets: 3, reps: "12-15", rpe: 8, restSec: 90, note: "pec deck — squeeze, don't bounce" },
      { name: "Seated Dumbbell Press", muscleGroup: "Shoulders", sets: 4, reps: "8-10", rpe: 8, restSec: 120, note: "priority — lagging delts" },
      { name: "Cable Lateral Raise", muscleGroup: "Shoulders", sets: 4, reps: "12-15", rpe: 8, restSec: 60, note: "priority — half-reps at the top for tension" },
      { name: "Rear Delt Fly", muscleGroup: "Shoulders", sets: 3, reps: "12-15", rpe: 8, restSec: 60, note: "priority — rounds out the shoulder line" },
      { name: "Cable Pushdown", muscleGroup: "Triceps", sets: 3, reps: "10-12", rpe: 8, restSec: 60 },
    ],
  },
  {
    name: "Lower A",
    focus: "Quads · Hamstrings · Glutes · Calves (machines only)",
    exercises: [
      { name: "Leg Press", muscleGroup: "Quads", sets: 4, reps: "10-12", rpe: 8, restSec: 150, note: "no squats — this is your main hinge-free quad builder" },
      { name: "Leg Extension", muscleGroup: "Quads", sets: 3, reps: "12-15", rpe: 8, restSec: 90 },
      { name: "Leg Curl", muscleGroup: "Hamstrings", sets: 4, reps: "10-12", rpe: 8, restSec: 90, note: "seated or lying — replaces RDLs, zero spinal strain" },
      { name: "Standing Calf Raise", muscleGroup: "Calves", sets: 4, reps: "12-15", rpe: 8, restSec: 60 },
      { name: "Cable Kickback", muscleGroup: "Glutes", sets: 3, reps: "12-15", rpe: 8, restSec: 60, note: "helps the lower-body storage tendency" },
    ],
  },
  {
    name: "Upper B",
    focus: "Back · Biceps · Rear delts",
    exercises: [
      { name: "T-Bar Row", muscleGroup: "Back", sets: 4, reps: "8-10", rpe: 8, restSec: 120, note: "keep torso supported — no jerking" },
      { name: "Lat Pulldown", muscleGroup: "Back", sets: 4, reps: "10-12", rpe: 8, restSec: 90, note: "wide grip — drive the V-taper" },
      { name: "Seated Cable Row", muscleGroup: "Back", sets: 3, reps: "10-12", rpe: 8, restSec: 90 },
      { name: "Face Pull", muscleGroup: "Back", sets: 3, reps: "12-15", rpe: 8, restSec: 60, note: "rear delts + posture" },
      { name: "Dumbbell Curl", muscleGroup: "Biceps", sets: 3, reps: "10-12", rpe: 8, restSec: 60, note: "seated, arms behind the line for stretch" },
      { name: "Hammer Curl", muscleGroup: "Biceps", sets: 3, reps: "10-12", rpe: 8, restSec: 60 },
    ],
  },
  {
    name: "Lower B",
    focus: "Quads · Hamstrings · Glutes · Core",
    exercises: [
      { name: "Leg Press", muscleGroup: "Quads", sets: 3, reps: "12-15", rpe: 8, restSec: 150, note: "feet higher on the plate — more glute/ham" },
      { name: "Leg Curl", muscleGroup: "Hamstrings", sets: 4, reps: "10-12", rpe: 8, restSec: 90 },
      { name: "Leg Extension", muscleGroup: "Quads", sets: 3, reps: "12-15", rpe: 8, restSec: 90 },
      { name: "Standing Calf Raise", muscleGroup: "Calves", sets: 3, reps: "15-20", rpe: 8, restSec: 60 },
      { name: "Glute Bridge", muscleGroup: "Glutes", sets: 3, reps: "15", rpe: 7, restSec: 60, note: "bodyweight — spine-safe" },
      { name: "Plank", muscleGroup: "Core", sets: 3, reps: "45s", rpe: 8, restSec: 60, note: "hold — brace, don't sag" },
    ],
  },
];

const NUTRITION_MD = `## Low-Budget Hypertrophy Nutrition (Desi Meals)

### 1. Where your calories come from
Your base is **roti/rice + chicken** — genuinely solid for hypertrophy on a budget. The two real leaks are (a) skipping breakfast, and (b) chips/chocolate eating into your calorie target. Neither is banned; both get structured.

### 2. Protein (the priority)
Target **1.6–2.2 g per kg of bodyweight** per day. Cheap sources, in order of value:
- **Chicken** (your base — keep a full portion at lunch AND dinner)
- **Eggs** (cheapest complete protein available)
- **Daal / lentils** (pair with rice for a complete protein)
- **Dahi / yogurt** (2–3 tbsp with meals adds easy protein + digestion)
- **Soya chunks** (very cheap, nearly pure protein — great meat alternative days)
- **Milk** (if you drink chai, add milk — it counts)

### 3. Fix the two weak points
- **Breakfast = chai only:** fine, but then lunch and dinner must each carry ~40–50 g protein. Optionally add 2 eggs or a bowl of dahi at chai time when you can — it's cheap and takes 5 minutes.
- **Chips & chocolate:** plan them. Keep a set budget (e.g. one small packet of chips + one small chocolate = ~300–400 kcal) and eat them AFTER a meal, not instead of one. If fat loss stalls, that's the first thing to trim.

### 4. Sample day (low budget, desi, ~typical calories)
| Meal | What | Rough macros |
|---|---|---|
| Chai (morning) | chai with milk + 2 eggs (optional) | ~150–250 kcal, ~12 g protein |
| Lunch | 3–4 roti (or 1.5–2 cups rice) + 1 full chicken portion (or daal) + sabzi + dahi | ~800–950 kcal, ~45 g protein |
| Snack | planned chips/chocolate OR roasted chana + fruit | ~250–400 kcal |
| Dinner | 3–4 roti (or rice) + chicken (or daal + soya chunks) + sabzi | ~800–950 kcal, ~45 g protein |
| **Total** | | **~2,000–2,500 kcal, ~100–120 g protein** |

Fruit (cheap and available): banana, seasonal local fruit, apple — 1–2 a day.

### 5. Hydration & supplements
- Water: **2 L → ~3 L/day**.
- **Creatine 3–5 g daily** — the single cheapest, best-evidenced supplement. No timing magic needed; just be consistent.
- If you add whey later, it's convenient, not necessary — chicken/eggs/daal cover you.

### 6. Fat-loss vs lean-gain
- Your stated concern is lower-body fat storage → aim for a **small deficit** (~300 kcal below maintenance) or a **body recomp** once your exact maintenance is known: keep protein high, keep training hard, and let the weekly weight trend (3-week rolling average in the app) tell you whether to move calories ±150–250.
- **Lean gain** (when bulking): +200–300 kcal over maintenance, mostly from extra roti/rice + chicken.

### 7. Exact numbers
Your exact calorie and macro targets are calculated from age, sex, height and weight — enter them in **Settings → Profile**, then ask the coach for the nutrition plan again and it will use your real numbers. Formulas used: BMR (Mifflin-St Jeor), TDEE = BMR × activity factor (desk job ≈ 1.375), protein = bodyweight × 1.6–2.2.

### 8. Reassessment (every 4 weeks)
- Weigh in morning, fasted, 2–3×/week; watch the 7-day rolling average, not daily swings.
- Progress photos monthly, tape measurements every 2–4 weeks.
- Add weight to lifts when you hit the top of the rep range with clean form (the app's plateau detection flags stalls).
- If weight trends the wrong way for 2+ weeks, adjust calories ±150–250 before changing anything else.
- Deload every 6–8 weeks (drop sets/load ~40%, keep reps) — especially relevant with your lower-back constraint.`;

async function latestLifts(userId: string): Promise<Map<string, { weightKg: number; reps: number }>> {
  const sets = await prisma.exerciseSet.findMany({
    where: { workout: { userId }, weightKg: { not: null } },
    orderBy: { workout: { date: "desc" } },
    select: { exercise: true, weightKg: true, reps: true },
    take: 400,
  });
  const map = new Map<string, { weightKg: number; reps: number }>();
  for (const s of sets) {
    if (!map.has(s.exercise) && s.weightKg != null) {
      map.set(s.exercise, { weightKg: s.weightKg, reps: s.reps });
    }
  }
  return map;
}

function suggestWeight(
  latest: Map<string, { weightKg: number; reps: number }>,
  exercise: string,
  targetReps: string,
): number | null {
  const firstRep = parseInt(targetReps.split("-")[0] ?? "8", 10);
  if (Number.isNaN(firstRep) || firstRep < 1) return null;
  const lift = latest.get(exercise);
  if (!lift) return null;
  const e1rm = lift.weightKg * (1 + (lift.reps || firstRep) / 30);
  const suggested = e1rm / (1 + firstRep / 30);
  return Math.max(2.5, Math.round(suggested / 2.5) * 2.5);
}

async function main() {
  const user = await prisma.user.findUnique({ where: { email: EMAIL } });
  if (!user) {
    console.error(`User not found: ${EMAIL}`);
    process.exit(1);
  }

  // 1) Profile from the intake.
  await prisma.user.update({
    where: { id: user.id },
    data: {
      preferredSplit: "Upper/Lower",
      gymEquipment: "barbell,dumbbells,rack,cables,machine,leg press",
      goals:
        "Hypertrophy. Lagging shoulders (side + rear delts) and wants a wider back (V-taper). MUST avoid all spinal loading: no deadlifts, no squats, no good mornings — legs are machine-based only (leg press, leg curl, leg extension). Desk job, very low food budget, home-cooked desi meals, lower-body fat storage tendency.",
    },
  });

  // 2) Deactivate old plans and bake the active split.
  await prisma.aIPlan.updateMany({ where: { userId: user.id }, data: { active: false } });

  const lifts = await latestLifts(user.id);
  const splitTitle = "4-Day Upper/Lower — Machine Legs, No Spinal Loading";
  const splitContent = [
    `## ${splitTitle}`,
    "",
    "Built from your intake: your own upper-body staples kept, legs routed entirely through machines (leg press, leg curl, leg extension) to protect your lower back, and extra volume on the delts for your lagging shoulders. Weights are scaled from your logged lifts where available — where none exist, work to the stated RPE.",
    "",
    ...DAYS.map((day) => {
      const lines = [`### ${day.name}`, `*${day.focus}*`, ""];
      for (const ex of day.exercises) {
        const w = suggestWeight(lifts, ex.name, ex.reps);
        const weight = w != null ? ` @ ${w} kg` : " @ target RPE";
        const note = ex.note ? ` — ${ex.note}` : "";
        lines.push(`- ${ex.name}: ${ex.sets} × ${ex.reps}${weight} · RPE ${ex.rpe} · rest ${ex.restSec}s${note}`);
      }
      return lines.join("\n");
    }),
  ].join("\n");

  const split = await prisma.aIPlan.create({
    data: {
      userId: user.id,
      kind: "split",
      title: splitTitle,
      content: splitContent,
      active: true,
      days: {
        create: DAYS.map((day, i) => ({
          dayNumber: i + 1,
          name: day.name,
          focus: day.focus,
          exercises: {
            create: day.exercises.map((ex, j) => ({
              name: ex.name,
              muscleGroup: ex.muscleGroup,
              sets: ex.sets,
              reps: ex.reps,
              weightKg: suggestWeight(lifts, ex.name, ex.reps),
              rpe: ex.rpe,
              restSec: ex.restSec,
              order: j,
            })),
          },
        })),
      },
    },
  });

  // 3) Nutrition plan from the intake.
  const nutrition = await prisma.aIPlan.create({
    data: { userId: user.id, kind: "nutrition", title: "Low-Budget Hypertrophy — Desi Nutrition Plan", content: NUTRITION_MD },
  });

  const weights = DAYS.flatMap((d) => d.exercises.map((e) => suggestWeight(lifts, e.name, e.reps)))
    .filter((w): w is number => w != null).length;
  console.log(`Baked for ${EMAIL}`);
  console.log(`  split: ${split.id} (${DAYS.length} days, ${weights} exercises with suggested kg)`);
  console.log(`  nutrition: ${nutrition.id}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
