"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import {
  Activity,
  Bot,
  CalendarCheck,
  Dumbbell,
  Footprints,
  LayoutDashboard,
  LogOut,
  Ruler,
  Settings,
  Utensils,
} from "lucide-react";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/today", label: "Today", icon: CalendarCheck },
  { href: "/training", label: "Training", icon: Dumbbell },
  { href: "/nutrition", label: "Nutrition", icon: Utensils },
  { href: "/recovery", label: "Recovery", icon: Activity },
  { href: "/body", label: "Body", icon: Ruler },
  { href: "/lifestyle", label: "Lifestyle", icon: Footprints },
  { href: "/coach", label: "AI Coach", icon: Bot },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function AppShell({
  user,
  children,
}: {
  user: { name?: string | null; email?: string | null };
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  return (
    <div className="min-h-full lg:flex">
      {/* Desktop sidebar */}
      <aside className="hidden w-60 shrink-0 border-r border-stone-200 bg-white lg:flex lg:flex-col">
        <div className="flex h-full flex-col px-4 py-6">
          <Link href="/dashboard" className="mb-8 flex items-center gap-2.5 px-2">
            <span className="flex size-8 items-center justify-center rounded-lg bg-teal-700 text-sm font-bold text-white">
              H
            </span>
            <span className="text-[15px] font-semibold tracking-tight text-stone-900">Hyperload</span>
          </Link>

          <nav className="flex flex-1 flex-col gap-0.5" aria-label="Main">
            {NAV.map((item) => {
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                    active
                      ? "bg-teal-50 text-teal-900"
                      : "text-stone-600 hover:bg-stone-100 hover:text-stone-900",
                  )}
                >
                  <Icon className={cn("size-4", active ? "text-teal-700" : "text-stone-400")} />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="mt-6 border-t border-stone-200 pt-4">
            <div className="px-3 pb-3">
              <p className="truncate text-sm font-medium text-stone-900">{user.name || "Athlete"}</p>
              <p className="truncate text-xs text-stone-500">{user.email}</p>
            </div>
            <button
              onClick={() => signOut({ callbackUrl: "/" })}
              className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-stone-600 transition-colors hover:bg-stone-100 hover:text-stone-900"
            >
              <LogOut className="size-4 text-stone-400" />
              Sign out
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile top bar */}
      <div className="sticky top-0 z-20 border-b border-stone-200 bg-white/90 backdrop-blur lg:hidden">
        <div className="flex items-center justify-between px-4 py-3">
          <Link href="/dashboard" className="flex items-center gap-2">
            <span className="flex size-7 items-center justify-center rounded-lg bg-teal-700 text-xs font-bold text-white">
              H
            </span>
            <span className="text-sm font-semibold tracking-tight text-stone-900">Hyperload</span>
          </Link>
          <button
            onClick={() => signOut({ callbackUrl: "/" })}
            className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-stone-600 hover:bg-stone-100"
          >
            <LogOut className="size-3.5" />
            Sign out
          </button>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-2" aria-label="Main">
          {NAV.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors",
                  active ? "bg-teal-700 text-white" : "bg-stone-100 text-stone-600 hover:bg-stone-200",
                )}
              >
                <Icon className="size-3.5" />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Main content */}
      <div className="min-w-0 flex-1">
        <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-10 lg:py-10">{children}</div>
      </div>
    </div>
  );
}
