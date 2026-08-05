import Link from "next/link";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-full flex-col items-center justify-center bg-stone-50 px-4 py-12">
      <Link href="/" className="mb-8 flex items-center gap-2.5">
        <span className="flex size-8 items-center justify-center rounded-lg bg-teal-700 text-sm font-bold text-white">
          H
        </span>
        <span className="text-[15px] font-semibold tracking-tight text-stone-900">Hyperload</span>
      </Link>
      {children}
    </div>
  );
}
