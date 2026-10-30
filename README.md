# Hyperload — Personal AI Trainer

A comprehensive training web app that ingests your workout, nutrition, recovery and body-composition
data, then uses the **Google Gemini API** to generate dynamic, personalized fitness and nutrition
recommendations grounded in what you've *actually* logged.

Built with **Next.js 16 (App Router)**, **Tailwind CSS v4**, **Prisma**, and **NextAuth v5**. Media is
stored in any **S3-compatible bucket** (or locally in development). Charts are rendered with **Recharts**.

> The UI is deliberately minimal and calm — no neon, no glow, no cluttered backgrounds.

---

## Features

### AI Brain (Gemini)
- **Training split generator** — reads your last 8 weeks of volume per muscle group, best lifts and
  detected plateaus, then outputs a full weekly split with exact exercises, sets × reps, %1RM / RPE / RIR,
  rest times, progression rules, and equipment-free alternatives.
- **Nutrition plan generator** — calorie/protein targets, a day of eating, and weekly adjustment strategy
  based on your body-weight trend.
- **Coach Q&A** — answers any training/nutrition question with your live data in mind.
- **Exercise alternatives** — suggests substitutes for missing equipment (falls back to a built-in
  67-exercise catalogue when the API is unavailable).
- All AI calls happen **server-side**; the API key never reaches the browser.

### Training tracker
- Log workouts with **sets, reps, weight, RPE and RIR** per exercise (dynamic exercise rows, catalogue autofill).
- **Weekly volume per muscle group** chart (tonnage over the last 8 weeks).
- **Progression tracking** — best estimated 1RM (Epley formula) per session per lift.
- **Plateau detection** — compares e1RM across sessions and flags stalls with coaching advice.
- **Form-video check-ins** — upload technique videos for review.

### Nutrition & recovery
- Daily **calories and macros** with a protein-first target bar.
- **7-day rolling average** body weight to smooth daily fluctuations.
- Subjective logs: **diet adherence, hunger, energy, digestion, soreness, joint niggles, fatigue**,
  with a weekly readiness radar and composite recovery score.

### Body composition & lifestyle
- **Morning fasted progress photos** (upload + gallery).
- **Tape measurements** (waist, chest, arms, thighs) and **DEXA / caliper body fat %** with trend chart.
- Daily **sleep** (hours + quality), **stress, steps/NEAT, hydration**, and an optional **menstrual cycle
  phase tracker**.

### Infrastructure
- Secure credentials auth (**NextAuth v5**, bcrypt, JWT sessions, edge middleware route guard, rate
  limiting, SVG uploads blocked).
- **S3-compatible storage** with a transparent local-filesystem fallback for development.
- Prisma + SQLite out of the box, **PostgreSQL-ready schema** (see below).

---

## Quick start

```bash
npm install
cp .env.example .env          # then fill in values
npx prisma migrate dev        # create the database
npx prisma db seed            # exercise catalogue (67 exercises)
npm run dev                   # http://localhost:3000
```

Open the app, **create an account**, and start logging. The AI coach works as soon as you add a
`GEMINI_API_KEY`; until then it shows a friendly notice and exercise alternatives still work from the
catalogue.

---

## Environment variables

| Variable | Description |
| --- | --- |
| `DATABASE_URL` | SQLite `file:./dev.db` for local dev, or a `postgresql://…` string for production. |
| `AUTH_SECRET` | NextAuth secret. Generate with `openssl rand -base64 32`. |
| `GEMINI_API_KEY` | Google AI Studio key: <https://aistudio.google.com/apikey>. |
| `GEMINI_MODEL` | Default `gemini-2.5-flash`. |
| `S3_ENDPOINT` | S3-compatible endpoint (MinIO, R2, B2…). Leave empty for AWS default. |
| `S3_REGION` | Region, default `auto`. |
| `S3_ACCESS_KEY_ID` / `S3_SECRET_ACCESS_KEY` | Bucket credentials. |
| `S3_BUCKET` | Bucket name. |
| `S3_PUBLIC_URL` | Public base URL for objects (e.g. your CDN / R2 custom domain). |

When S3 credentials are absent, uploads are written to `./public/uploads` (development only — do not
rely on this in production; runtime-written files are not served by static hosting).

---

## Moving to PostgreSQL

The schema is written to be Postgres-compatible as-is:

1. Provision a Postgres database (or run one via Docker).
2. In `prisma/schema.prisma`, change the datasource provider to `postgresql`:
   ```prisma
   datasource db {
     provider = "postgresql"
     url      = env("DATABASE_URL")
   }
   ```
3. Point `DATABASE_URL` at Postgres and run:
   ```bash
   npx prisma migrate dev
   npx prisma db seed
   ```

---

## Project structure

```
prisma/
  schema.prisma        # all models (User, Workout, ExerciseSet, NutritionLog, RecoveryLog,
                       # SleepLog, LifestyleLog, MeasurementLog, Media, AIPlan, Exercise)
  seed.ts              # exercise catalogue
src/
  app/
    page.tsx                    # landing page
    (auth)/login|register       # sign in / sign up
    (app)/                      # authenticated shell (sidebar)
      dashboard/                # live stats + charts
      training/                 # workout logger, volume, progression/plateaus
      nutrition/                # macros, protein target, body-weight trend
      recovery/                 # subjective readiness logs + radar
      body/                     # progress photos, measurements
      lifestyle/                # sleep, stress, steps, hydration, menstrual, form videos
      coach/                    # AI plans, Q&A, exercise alternatives
      settings/                 # athlete profile (feeds the AI context)
    api/
      auth/[...nextauth]        # NextAuth route handlers
      register/                 # account creation (bcrypt, rate-limited)
      profile/                  # athlete profile GET/PUT
      training/workouts         # create / list workouts with sets
      nutrition, bodyweight, recovery, sleep, lifestyle, measurements   # log endpoints
      stats/volume, stats/progression   # analytics for charts + plateau detection
      media, media/upload       # S3-compatible upload + listing
      ai/plan, ai/alternatives, ai/plans  # Gemini endpoints (server-side key)
  components/
    ui.tsx                      # design-system primitives (Button, Card, Slider, Stat…)
    charts.tsx                  # Recharts wrappers (volume, weight, macros, radar…)
    app-shell.tsx               # sidebar + mobile nav
    media-upload.tsx / media-gallery.tsx
    markdown.tsx                # styled rendering of AI output
  lib/
    prisma.ts  auth.ts  gemini.ts  storage.ts  stats.ts  validators.ts  rate-limit.ts  utils.ts
  middleware.ts                 # route guard (edge, via next-auth getToken)
```

---

## Analytics notes

- **Weekly volume** = Σ (weight × reps) per muscle group, bucketed by ISO week (Monday start).
- **Estimated 1RM** uses the Epley formula: `weight × (1 + reps/30)`.
- **Plateau detection**: compares the average best e1RM of the second half of sessions against the first
  half; <2% change over the trailing half is flagged as a stall.
- **Body-weight trend**: rolling average over the trailing 7 days of entries.

---

## Security

- Passwords hashed with bcrypt (cost 12); login path equalized against timing-based user enumeration.
- JWT sessions signed by NextAuth; middleware guards all private pages and `/api` routes.
- Rate limiting on registration, AI generation and uploads (in-memory sliding window).
- Uploads restricted to image/video MIME types; `image/svg+xml` is explicitly blocked to prevent
  stored-XSS; 25 MB size cap.
- The Gemini key lives only in the environment and is sent via the `x-goog-api-key` header.

---

## Android Build (Capacitor)

This repository includes an Android Capacitor wrapper (`capacitor.config.ts`, `android/`):

```bash
# Build Next.js output and sync native Android project
npm run build
npx cap sync android
npx cap open android
```
