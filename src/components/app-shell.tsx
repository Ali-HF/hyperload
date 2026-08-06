"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { AgentWidget } from "@/components/agent-widget";
import { Logo3D } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import {
  Activity,
  Bot,
  CalendarCheck,
  Dumbbell,
  Footprints,
  LayoutDashboard,
  LogOut,
  MoreHorizontal,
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

// Primary tabs pinned to the mobile bottom bar; the rest live behind "More".
const MOBILE_PRIMARY = ["/dashboard", "/today", "/training", "/coach", "/settings"];
const MOBILE_MORE = NAV.filter((n) => !MOBILE_PRIMARY.includes(n.href));

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AppShell({
  user,
  children,
}: {
  user: { name?: string | null; email?: string | null };
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [moreOpen, setMoreOpen] = useState(false);

  const primary = NAV.filter((n) => MOBILE_PRIMARY.includes(n.href));

  return (
    <div className="min-h-full lg:flex">
      {/* Desktop sidebar */}
      <aside className="hidden w-60 shrink-0 border-r border-stone-200 bg-white lg:flex lg:flex-col">
        <div className="flex h-full flex-col px-4 py-6">
          <Link href="/dashboard" className="mb-8 flex items-center gap-2.5 px-2">
            <Logo3D />
            <span className="text-[15px] font-bold tracking-tight text-stone-900">Hyperload</span>
          </Link>

          <nav className="flex flex-1 flex-col gap-0.5" aria-label="Main">
            {NAV.map((item) => {
              const active = isActive(pathname, item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                    active
                      ? "nav-pill-3d bg-stone-900 font-semibold text-white"
                      : "text-stone-600 hover:bg-stone-100 hover:text-stone-900",
                  )}
                >
                  <Icon className={cn("size-4", active ? "text-teal-400" : "text-stone-400")} />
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
            <div className="flex items-center gap-2 px-3">
              <ThemeToggle />
              <button
                onClick={() => signOut({ callbackUrl: "/" })}
                className="flex flex-1 items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-stone-600 transition-colors hover:bg-stone-100 hover:text-stone-900"
              >
                <LogOut className="size-4 text-stone-400" />
                Sign out
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile top bar (slim) */}
      <div className="sticky top-0 z-30 border-b border-stone-200 bg-white/90 backdrop-blur lg:hidden">
        <div className="flex items-center justify-between px-4 py-3">
          <Link href="/dashboard" className="flex items-center gap-2">
            <Logo3D size="sm" />
            <span className="text-sm font-bold tracking-tight text-stone-900">Hyperload</span>
          </Link>
          <div className="flex items-center gap-1.5">
            <ThemeToggle compact />
            <button
              onClick={() => signOut({ callbackUrl: "/" })}
              className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-stone-600 hover:bg-stone-100"
            >
              <LogOut className="size-3.5" />
              Sign out
            </button>
          </div>
        </div>
      </div>

      {/* Main content */}
      <div className="min-w-0 flex-1">
        <div className="mx-auto w-full max-w-6xl px-4 pb-28 pt-6 sm:px-6 lg:px-10 lg:pb-10 lg:pt-10">
          {children}
        </div>
      </div>

      {/* Mobile bottom navigation */}
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-stone-200 bg-white pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        <div className="grid grid-cols-5">
          {primary.map((item) => {
            const active = isActive(pathname, item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-14 flex-col items-center justify-center gap-1 text-[10px] font-medium transition-colors",
                  active ? "text-stone-900" : "text-stone-400 hover:text-stone-700",
                )}
              >
                <Icon
                  className={cn(
                    "size-5 rounded-md transition-colors",
                    active && "bg-stone-900 p-1 text-teal-400 shadow-[2px_2px_0_rgba(18,16,6,0.4)]",
                  )}
                />
                {item.label}
              </Link>
            );
          })}
        </div>

        {/* "More" flyout */}
        <div className={cn("absolute inset-x-0 bottom-full", moreOpen ? "block" : "hidden")}>
          <div className="mx-3 mb-2 grid grid-cols-2 gap-2 rounded-xl border border-stone-200 bg-white p-3 shadow-lg">
            {MOBILE_MORE.map((item) => {
              const active = isActive(pathname, item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMoreOpen(false)}
                  className={cn(
                    "flex items-center gap-2.5 rounded-lg px-3 py-3 text-sm font-medium transition-colors",
                    active ? "bg-stone-900 text-white" : "text-stone-600 hover:bg-stone-100",
                  )}
                >
                  <Icon className={cn("size-4", active ? "text-teal-400" : "text-stone-400")} />
                  {item.label}
                </Link>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setMoreOpen(!moreOpen)}
          aria-expanded={moreOpen}
          className={cn(
            "absolute -top-12 right-3 flex items-center gap-1 rounded-full border border-stone-200 bg-white px-3 py-1.5 text-[11px] font-medium shadow-sm transition-colors",
            moreOpen ? "text-stone-900" : "text-stone-500 hover:text-stone-800",
          )}
        >
          <MoreHorizontal className="size-3.5" />
          {moreOpen ? "Close" : "More"}
        </button>
      </nav>

      {/* AI coach — available on every tab */}
      <AgentWidget />
    </div>
  );
}
