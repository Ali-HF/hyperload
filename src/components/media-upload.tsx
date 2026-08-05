"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { UploadCloud } from "lucide-react";
import { Button, Field, Input } from "@/components/ui";

export function MediaUpload({
  type,
  label,
  hint,
  accept,
}: {
  type: "progressPhoto" | "formVideo";
  label: string;
  hint?: string;
  accept: string;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [uploading, setUploading] = useState(false);

  const previewUrl = file ? URL.createObjectURL(file) : null;

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!file) return;
    setError(null);
    setUploading(true);
    try {
      const body = new FormData();
      body.append("file", file);
      body.append("type", type);
      body.append("note", note);
      const res = await fetch("/api/media/upload", { method: "POST", body });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Upload failed.");
        setUploading(false);
        return;
      }
      setFile(null);
      setNote("");
      if (inputRef.current) inputRef.current.value = "";
      setSuccess(true);
      router.refresh();
      setTimeout(() => setSuccess(false), 4000);
    } catch {
      setError("Something went wrong with the upload.");
    }
    setUploading(false);
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <Field label={label} hint={hint}>
        <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-stone-300 bg-stone-50 px-4 py-8 text-center transition-colors hover:border-teal-400 hover:bg-teal-50/40">
          {previewUrl ? (
            type === "progressPhoto" ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={previewUrl} alt="Preview" className="max-h-40 rounded-lg object-cover" />
            ) : (
              <video src={previewUrl} className="max-h-40 rounded-lg" controls muted />
            )
          ) : (
            <>
              <UploadCloud className="size-6 text-stone-400" />
              <span className="text-sm font-medium text-stone-600">
                {file ? file.name : uploading ? "Uploading…" : "Choose a file"}
              </span>
              <span className="text-xs text-stone-400">
                {file ? `${(file.size / 1024 / 1024).toFixed(1)} MB` : "max 25 MB"}
              </span>
            </>
          )}
          <input
            ref={inputRef}
            type="file"
            accept={accept}
            className="sr-only"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          />
        </label>
      </Field>

      <Field label="Note" hint="optional">
        <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Week 12, fasted, front" />
      </Field>

      <div className="flex items-center gap-3">
        <Button type="submit" disabled={!file} loading={uploading}>
          Upload
        </Button>
        {success && <span className="text-sm font-medium text-teal-700">Uploaded ✓</span>}
        {error && <span className="text-sm text-red-600">{error}</span>}
      </div>
    </form>
  );
}
