import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Providers } from "@/components/providers";
import { AppShell } from "@/components/app-shell";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { name: true, email: true },
  });

  return (
    <Providers session={session}>
      <AppShell
        user={{
          name: user?.name ?? session.user.name,
          email: user?.email ?? session.user.email,
        }}
      >
        {children}
      </AppShell>
    </Providers>
  );
}
