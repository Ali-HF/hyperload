import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Card, SectionHeader } from "@/components/ui";
import { ProfileForm } from "./profile-form";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const user = await prisma.user.findUnique({ where: { id: session.user.id } });
  if (!user) redirect("/login");

  return (
    <>
      <SectionHeader
        title="Settings"
        description="Your athlete profile. The AI coach reads these details alongside your tracked data every time it programmes for you."
      />
      <Card title="Profile" subtitle="Keeping this accurate makes every AI plan more specific">
        <ProfileForm
          initial={{
            name: user.name,
            age: user.age,
            sex: user.sex,
            heightCm: user.heightCm,
            trainingYears: user.trainingYears,
            goals: user.goals,
            preferredSplit: user.preferredSplit,
            gymEquipment: user.gymEquipment,
            dailyCalorieTarget: user.dailyCalorieTarget,
            dailyProteinTarget: user.dailyProteinTarget,
          }}
        />
      </Card>
    </>
  );
}
