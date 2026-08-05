import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { geminiConfigured } from "@/lib/gemini";
import { Alert, SectionHeader } from "@/components/ui";
import { CoachPanel } from "./coach-panel";

export const metadata: Metadata = { title: "AI Coach" };

export default async function CoachPage({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string }>;
}) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const { mode } = await searchParams;
  const initialMode = mode === "nutrition" || mode === "coach" ? mode : "split";

  return (
    <>
      <SectionHeader
        title="AI Coach"
        description="Training splits, nutrition plans and answers generated from your actual tracked data — not generic templates."
      />

      {!geminiConfigured() && (
        <Alert tone="amber" className="mb-6">
          <strong className="font-semibold">Gemini is not configured yet.</strong> Add{" "}
          <code className="rounded bg-white/60 px-1 font-mono text-[12px]">GEMINI_API_KEY</code> to your{" "}
          <code className="rounded bg-white/60 px-1 font-mono text-[12px]">.env</code> file and restart the dev
          server to enable AI generation. Exercise alternatives still work from the built-in catalogue.
        </Alert>
      )}

      <CoachPanel initialMode={initialMode} />
    </>
  );
}
