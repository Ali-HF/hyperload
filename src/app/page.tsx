import Link from "next/link";
import { Activity, Bot, Dumbbell, Ruler, Utensils } from "lucide-react";

const FEATURES = [
  {
    icon: Bot,
    title: "AI coaching that knows your numbers",
    body: "Gemini analyses your tracked lifts, nutrition and recovery to generate training splits, exact sets and reps, and equipment-aware alternatives.",
  },
  {
    icon: Dumbbell,
    title: "Precise training tracker",
    body: "Log sets, reps, weight and RPE/RIR. Watch weekly volume per muscle group and get alerted the moment a lift plateaus.",
  },
  {
    icon: Utensils,
    title: "Nutrition & recovery",
    body: "Track calories and macros with a protein-first lens, smooth out body-weight noise with a 7-day rolling average, and log subjective readiness.",
  },
  {
    icon: Ruler,
    title: "Body composition & lifestyle",
    body: "Morning progress photos, tape measurements, DEXA body fat, sleep, stress, steps, hydration and menstrual cycle — all in one place.",
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-full bg-stone-50">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-6 py-6">
        <div className="flex items-center gap-2.5">
          <span className="flex size-8 items-center justify-center rounded-lg bg-teal-700 text-sm font-bold text-white">
            H
          </span>
          <span className="text-[15px] font-semibold tracking-tight text-stone-900">Hyperload</span>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/login"
            className="rounded-lg px-4 py-2 text-sm font-medium text-stone-700 transition-colors hover:bg-stone-100"
          >
            Sign in
          </Link>
          <Link
            href="/register"
            className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-teal-800"
          >
            Get started
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl px-6">
        <section className="py-20 text-center sm:py-28">
          <p className="mx-auto mb-5 inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3 py-1 text-xs font-medium text-stone-600">
            <Activity className="size-3.5 text-teal-700" />
            Your training data, analysed
          </p>
          <h1 className="mx-auto max-w-3xl text-4xl font-semibold leading-tight tracking-tight text-stone-900 sm:text-5xl">
            A personal AI trainer that adapts to your actual progress
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-7 text-stone-500 sm:text-lg">
            Hyperload ingests your workouts, nutrition, recovery and body composition, then generates
            training programmes and recommendations grounded in what you&apos;ve really done — not generic advice.
          </p>
          <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href="/register"
              className="inline-flex h-11 w-full max-w-xs items-center justify-center rounded-lg bg-teal-700 px-6 text-sm font-medium text-white transition-colors hover:bg-teal-800"
            >
              Create your free account
            </Link>
            <Link
              href="/login"
              className="inline-flex h-11 w-full max-w-xs items-center justify-center rounded-lg border border-stone-300 bg-white px-6 text-sm font-medium text-stone-800 transition-colors hover:bg-stone-100"
            >
              Sign in
            </Link>
          </div>
        </section>

        <section className="grid gap-4 pb-20 sm:grid-cols-2">
          {FEATURES.map((f) => {
            const Icon = f.icon;
            return (
              <div
                key={f.title}
                className="rounded-xl border border-stone-200 bg-white p-6 shadow-sm transition-shadow hover:shadow-md"
              >
                <div className="mb-3 flex size-10 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
                  <Icon className="size-5" />
                </div>
                <h2 className="text-base font-semibold tracking-tight text-stone-900">{f.title}</h2>
                <p className="mt-1.5 text-sm leading-6 text-stone-500">{f.body}</p>
              </div>
            );
          })}
        </section>
      </main>

      <footer className="border-t border-stone-200 py-8 text-center text-xs text-stone-400">
        Hyperload — track, adapt, progress.
      </footer>
    </div>
  );
}
