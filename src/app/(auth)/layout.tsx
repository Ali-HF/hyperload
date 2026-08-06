import Link from "next/link";
import { Logo3D } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative flex min-h-full flex-col items-center justify-center bg-stone-50 px-4 py-12">
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-teal-100/60 to-transparent"
        aria-hidden
      />
      <div className="mb-8 flex w-full max-w-sm items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5">
          <Logo3D />
          <span className="text-[15px] font-bold tracking-tight text-stone-900">Hyperload</span>
        </Link>
        <ThemeToggle compact />
      </div>
      {children}
    </div>
  );
}
