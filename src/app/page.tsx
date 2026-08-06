import Link from "next/link";
import { Activity, Bot, Dumbbell, Ruler, Utensils } from "lucide-react";
import { Decor, Logo3D } from "@/components/logo";
import { Athlete3D } from "@/components/athlete";
import { ThemeToggle } from "@/components/theme-toggle";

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
      <header className="relative mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-6">
        <div className="flex items-center gap-2.5">
          <Logo3D />
          <span className="text-[15px] font-bold tracking-tight text-stone-900">Hyperload</span>
        </div>
        <div className="flex items-center gap-3">
          <ThemeToggle compact />
          <Link
            href="/login"
            className="rounded-lg px-4 py-2 text-sm font-medium text-stone-700 transition-colors hover:bg-stone-100"
          >
            Sign in
          </Link>
          <Link
            href="/register"
            className="press-3d inline-flex h-9 items-center rounded-lg bg-stone-900 px-4 text-sm font-semibold text-white transition-colors hover:bg-stone-800 [--press-color:rgba(11,10,4,0.55)]"
          >
            Get started
          </Link>
        </div>
      </header>

      <main className="relative mx-auto w-full max-w-6xl px-6">
        <Decor count={4} />

        <section className="relative grid items-center gap-12 py-16 sm:py-24 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="text-center lg:text-left">
            <p className="mx-auto mb-6 inline-flex items-center gap-1.5 rounded-full border-2 border-stone-900 bg-teal-100 px-3.5 py-1.5 text-xs font-semibold text-stone-900 shadow-[1px_1px_0_rgba(18,16,6,0.22)] lg:mx-0">
              <Activity className="size-3.5 text-stone-900" />
              Your training data, analysed
            </p>
            <h1 className="mx-auto max-w-3xl text-4xl font-bold leading-[1.08] tracking-tight text-stone-900 sm:text-6xl lg:mx-0">
              A personal AI trainer that{" "}
              <span className="highlight-3d">adapts</span> to your actual progress
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-base leading-7 text-stone-600 sm:text-lg lg:mx-0">
              Hyperload ingests your workouts, nutrition, recovery and body composition, then generates
              training programmes and recommendations grounded in what you&apos;ve really done — not generic advice.
            </p>
            <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row lg:justify-start">
              <Link
                href="/register"
                className="press-3d inline-flex h-12 w-full max-w-xs items-center justify-center rounded-xl bg-stone-900 px-6 text-sm font-bold text-white transition-colors hover:bg-stone-800 sm:w-auto [--press-color:rgba(11,10,4,0.55)]"
              >
                Create your free account
              </Link>
              <Link
                href="/login"
                className="press-3d inline-flex h-12 w-full max-w-xs items-center justify-center rounded-xl border-2 border-stone-900 bg-white px-6 text-sm font-bold text-stone-900 transition-colors hover:bg-teal-50 sm:w-auto [--press-color:rgba(18,16,6,0.45)]"
              >
                Sign in
              </Link>
            </div>
          </div>

          <div className="relative hidden justify-center sm:flex">
            <div className="w-64 lg:w-80">
              <Athlete3D />
            </div>
            <span className="absolute right-10 top-2 size-6 rotate-12 rounded-md border-2 border-stone-900 bg-teal-300 shadow-[2px_2px_0_rgba(18,16,6,0.3)] animate-float-y-sm" />
            <span className="absolute bottom-10 left-6 size-4 rounded-full border-2 border-stone-900 bg-stone-900/85 shadow-[1px_1px_0_rgba(18,16,6,0.25)] animate-float-y" />
            <span className="absolute bottom-2 right-4 size-5 rotate-45 rounded-md border-2 border-stone-900/70 bg-teal-100/80 shadow-[1px_1px_0_rgba(18,16,6,0.25)] animate-float-y-sm" />
          </div>
        </section>

        <section className="relative grid gap-5 pb-20 sm:grid-cols-2">
          {FEATURES.map((f) => {
            const Icon = f.icon;
            return (
              <div
                key={f.title}
                className="card-3d group rounded-xl bg-white p-6"
              >
                <div className="mb-3 flex size-11 items-center justify-center rounded-lg border-2 border-stone-900 bg-gradient-to-br from-teal-100 to-teal-300 text-stone-900 shadow-[2px_2px_0_rgba(18,16,6,0.28)] transition-transform duration-150 group-hover:-translate-y-0.5">
                  <Icon className="size-5" />
                </div>
                <h2 className="text-base font-bold tracking-tight text-stone-900">{f.title}</h2>
                <p className="mt-1.5 text-sm leading-6 text-stone-500">{f.body}</p>
              </div>
            );
          })}
        </section>
      </main>

      <footer className="border-t border-stone-200 py-8 text-center text-xs text-stone-500">
        Hyperload — track, adapt, progress.
      </footer>
    </div>
  );
}
