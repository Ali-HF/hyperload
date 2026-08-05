"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { formatDateFull } from "@/lib/utils";
import { EmptyState } from "@/components/ui";

interface MediaItem {
  id: string;
  type: string;
  url: string;
  mimeType: string | null;
  note: string | null;
  date: string;
}

export function MediaGallery({
  items,
  emptyTitle,
  emptyBody,
  gridClass = "grid-cols-2 sm:grid-cols-3",
}: {
  items: MediaItem[];
  emptyTitle: string;
  emptyBody: string;
  gridClass?: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);

  if (items.length === 0) {
    return <EmptyState title={emptyTitle} body={emptyBody} />;
  }

  async function onDelete(id: string) {
    if (!confirm("Delete this media item?")) return;
    setBusy(id);
    await fetch(`/api/media?id=${id}`, { method: "DELETE" });
    router.refresh();
  }

  return (
    <div className={`grid gap-3 ${gridClass}`}>
      {items.map((m) => (
        <figure key={m.id} className="group relative overflow-hidden rounded-lg border border-stone-200 bg-stone-100">
          {m.mimeType?.startsWith("video/") ? (
            <video src={m.url} controls preload="metadata" className="aspect-video w-full object-cover" />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={m.url} alt={m.note ?? "Media"} loading="lazy" className="aspect-square w-full object-cover" />
          )}
          <figcaption className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 bg-gradient-to-t from-stone-900/70 to-transparent px-2.5 pb-2 pt-6 text-[11px] text-white opacity-0 transition-opacity group-hover:opacity-100">
            <span className="truncate">{m.note ? `${m.note} · ` : ""}{formatDateFull(m.date)}</span>
            <button
              onClick={() => onDelete(m.id)}
              disabled={busy === m.id}
              aria-label="Delete"
              className="rounded-md p-1 hover:bg-white/20 disabled:opacity-50"
            >
              <Trash2 className="size-3.5" />
            </button>
          </figcaption>
        </figure>
      ))}
    </div>
  );
}
