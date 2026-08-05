import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

// [name, muscleGroup, equipment, category, isPrimary]
const exercises: [string, string, string, string, boolean][] = [
  // Chest
  ["Bench Press", "Chest", "Barbell", "compound", true],
  ["Incline Bench Press", "Chest", "Barbell", "compound", false],
  ["Dumbbell Bench Press", "Chest", "Dumbbell", "compound", true],
  ["Incline Dumbbell Press", "Chest", "Dumbbell", "compound", false],
  ["Chest Fly", "Chest", "Machine", "isolation", true],
  ["Cable Crossover", "Chest", "Cable", "isolation", false],
  ["Push-Up", "Chest", "Bodyweight", "compound", true],
  ["Dip (Chest)", "Chest", "Bodyweight", "compound", false],
  // Back
  ["Deadlift", "Back", "Barbell", "compound", true],
  ["Conventional Deadlift", "Back", "Barbell", "compound", false],
  ["Pull-Up", "Back", "Bodyweight", "compound", true],
  ["Lat Pulldown", "Back", "Cable", "compound", true],
  ["Barbell Row", "Back", "Barbell", "compound", true],
  ["Seated Cable Row", "Back", "Cable", "compound", false],
  ["Single-Arm Dumbbell Row", "Back", "Dumbbell", "compound", false],
  ["T-Bar Row", "Back", "Barbell", "compound", false],
  ["Straight-Arm Pulldown", "Back", "Cable", "isolation", false],
  ["Face Pull", "Back", "Cable", "isolation", false],
  ["Rack Pull", "Back", "Barbell", "compound", false],
  // Shoulders
  ["Overhead Press", "Shoulders", "Barbell", "compound", true],
  ["Seated Dumbbell Press", "Shoulders", "Dumbbell", "compound", true],
  ["Arnold Press", "Shoulders", "Dumbbell", "compound", false],
  ["Lateral Raise", "Shoulders", "Dumbbell", "isolation", true],
  ["Cable Lateral Raise", "Shoulders", "Cable", "isolation", false],
  ["Front Raise", "Shoulders", "Dumbbell", "isolation", false],
  ["Rear Delt Fly", "Shoulders", "Dumbbell", "isolation", false],
  ["Reverse Pec Deck", "Shoulders", "Machine", "isolation", false],
  ["Shrug", "Shoulders", "Dumbbell", "isolation", false],
  // Biceps
  ["Barbell Curl", "Biceps", "Barbell", "isolation", true],
  ["Dumbbell Curl", "Biceps", "Dumbbell", "isolation", true],
  ["Hammer Curl", "Biceps", "Dumbbell", "isolation", false],
  ["Incline Dumbbell Curl", "Biceps", "Dumbbell", "isolation", false],
  ["Cable Curl", "Biceps", "Cable", "isolation", false],
  ["Preacher Curl", "Biceps", "Machine", "isolation", false],
  ["Chin-Up", "Biceps", "Bodyweight", "compound", false],
  // Triceps
  ["Close-Grip Bench Press", "Triceps", "Barbell", "compound", true],
  ["Skull Crusher", "Triceps", "Barbell", "isolation", true],
  ["Cable Pushdown", "Triceps", "Cable", "isolation", true],
  ["Overhead Triceps Extension", "Triceps", "Dumbbell", "isolation", false],
  ["Triceps Dip", "Triceps", "Bodyweight", "compound", false],
  ["Bench Dip", "Triceps", "Bodyweight", "isolation", false],
  // Quads
  ["Back Squat", "Quads", "Barbell", "compound", true],
  ["Front Squat", "Quads", "Barbell", "compound", true],
  ["Leg Press", "Quads", "Machine", "compound", true],
  ["Hack Squat", "Quads", "Machine", "compound", false],
  ["Leg Extension", "Quads", "Machine", "isolation", true],
  ["Bulgarian Split Squat", "Quads", "Dumbbell", "compound", false],
  ["Goblet Squat", "Quads", "Dumbbell", "compound", false],
  ["Lunge", "Quads", "Dumbbell", "compound", false],
  // Hamstrings / Glutes
  ["Romanian Deadlift", "Hamstrings", "Barbell", "compound", true],
  ["Leg Curl", "Hamstrings", "Machine", "isolation", true],
  ["Hip Thrust", "Glutes", "Barbell", "compound", true],
  ["Glute Bridge", "Glutes", "Bodyweight", "compound", false],
  ["Cable Kickback", "Glutes", "Cable", "isolation", false],
  ["Good Morning", "Hamstrings", "Barbell", "compound", false],
  ["Sumo Deadlift", "Glutes", "Barbell", "compound", false],
  // Calves
  ["Standing Calf Raise", "Calves", "Machine", "isolation", true],
  ["Seated Calf Raise", "Calves", "Machine", "isolation", false],
  ["Calf Press on Leg Press", "Calves", "Machine", "isolation", false],
  // Core
  ["Plank", "Core", "Bodyweight", "isolation", true],
  ["Hanging Leg Raise", "Core", "Bodyweight", "isolation", true],
  ["Cable Crunch", "Core", "Cable", "isolation", false],
  ["Ab Wheel Rollout", "Core", "Bodyweight", "compound", false],
  ["Russian Twist", "Core", "Dumbbell", "isolation", false],
  ["Dead Bug", "Core", "Bodyweight", "isolation", false],
  // Forearms
  ["Wrist Curl", "Forearms", "Dumbbell", "isolation", false],
  ["Farmer's Carry", "Forearms", "Dumbbell", "compound", false],
];

async function main() {
  const count = await prisma.exercise.count();
  if (count > 0) {
    console.log(`Exercise catalogue already seeded (${count} rows). Skipping.`);
    return;
  }
  await prisma.exercise.createMany({
    data: exercises.map(([name, muscleGroup, equipment, category, isPrimary]) => ({
      name,
      muscleGroup,
      equipment,
      category,
      isPrimary,
    })),
  });
  console.log(`Seeded ${exercises.length} exercises.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
