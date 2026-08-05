import { z } from "zod";

export const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8, "Password must be at least 8 characters"),
  name: z.string().min(1).max(80).optional(),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const profileSchema = z.object({
  name: z.string().min(1).max(80).optional(),
  age: z.coerce.number().int().min(13).max(100).optional().nullable(),
  sex: z.enum(["male", "female", "other"]).optional().nullable(),
  heightCm: z.coerce.number().min(50).max(260).optional().nullable(),
  trainingYears: z.coerce.number().min(0).max(60).optional().nullable(),
  goals: z.string().max(2000).optional().nullable(),
  preferredSplit: z.string().max(40).optional().nullable(),
  gymEquipment: z.string().max(300).optional().nullable(),
  dailyCalorieTarget: z.coerce.number().int().min(800).max(10000).optional().nullable(),
  dailyProteinTarget: z.coerce.number().int().min(0).max(1000).optional().nullable(),
});

const setSchema = z.object({
  exercise: z.string().min(1).max(80),
  muscleGroup: z.string().min(1).max(40),
  equipment: z.string().max(40).optional().nullable(),
  category: z.enum(["compound", "isolation"]).optional().nullable(),
  setNumber: z.coerce.number().int().min(1),
  reps: z.coerce.number().int().min(0).max(200),
  weightKg: z.coerce.number().min(0).max(2000).optional().nullable(),
  rpe: z.coerce.number().min(0).max(10).optional().nullable(),
  rir: z.coerce.number().int().min(0).max(20).optional().nullable(),
  notes: z.string().max(300).optional().nullable(),
});

export const workoutSchema = z.object({
  date: z.string().optional(),
  name: z.string().max(80).optional().nullable(),
  notes: z.string().max(1000).optional().nullable(),
  sets: z.array(setSchema).min(1),
});

export const nutritionSchema = z.object({
  date: z.string().optional(),
  calories: z.coerce.number().int().min(0).max(20000),
  protein: z.coerce.number().int().min(0).max(2000),
  carbs: z.coerce.number().int().min(0).max(5000).optional().nullable(),
  fat: z.coerce.number().int().min(0).max(3000).optional().nullable(),
  fiber: z.coerce.number().int().min(0).max(1000).optional().nullable(),
});

export const bodyWeightSchema = z.object({
  date: z.string().optional(),
  weightKg: z.coerce.number().min(20).max(500),
});

export const recoverySchema = z.object({
  date: z.string().optional(),
  dietAdherence: z.coerce.number().int().min(1).max(10).optional().nullable(),
  hunger: z.coerce.number().int().min(1).max(10).optional().nullable(),
  energy: z.coerce.number().int().min(1).max(10).optional().nullable(),
  digestion: z.coerce.number().int().min(1).max(10).optional().nullable(),
  soreness: z.coerce.number().int().min(1).max(10).optional().nullable(),
  jointNiggles: z.coerce.number().int().min(1).max(10).optional().nullable(),
  fatigue: z.coerce.number().int().min(1).max(10).optional().nullable(),
  notes: z.string().max(1000).optional().nullable(),
});

export const sleepSchema = z.object({
  date: z.string().optional(),
  hours: z.coerce.number().min(0).max(24),
  quality: z.coerce.number().int().min(1).max(10).optional().nullable(),
});

export const lifestyleSchema = z.object({
  date: z.string().optional(),
  stress: z.coerce.number().int().min(1).max(10).optional().nullable(),
  steps: z.coerce.number().int().min(0).max(300000).optional().nullable(),
  hydrationL: z.coerce.number().min(0).max(20).optional().nullable(),
  menstrual: z.enum(["none", "period", "follicular", "ovulation", "luteal"]).optional().nullable(),
  notes: z.string().max(1000).optional().nullable(),
});

export const measurementSchema = z.object({
  date: z.string().optional(),
  waistCm: z.coerce.number().min(20).max(400).optional().nullable(),
  chestCm: z.coerce.number().min(20).max(400).optional().nullable(),
  armCm: z.coerce.number().min(10).max(200).optional().nullable(),
  thighCm: z.coerce.number().min(10).max(300).optional().nullable(),
  bodyFatPct: z.coerce.number().min(1).max(70).optional().nullable(),
  method: z.string().max(40).optional().nullable(),
});

export const aiPlanSchema = z.object({
  kind: z.enum(["split", "nutrition", "coach", "alternatives"]),
  prompt: z.string().max(4000).optional(),
  exercise: z.string().max(80).optional(),
  equipment: z.string().max(300).optional(),
});

export const splitIntakeSchema = z.object({
  daysPerWeek: z.coerce.number().int().min(2).max(6),
  goal: z.enum(["strength", "hypertrophy", "fat loss", "general fitness"]),
  experience: z.enum(["beginner", "intermediate", "advanced"]),
  equipment: z.array(z.string().min(1).max(40)).max(12),
  splitStyle: z.string().max(40).optional(),
  notes: z.string().max(600).optional(),
});

export const profileUpdateSchema = profileSchema;
