"use client";

import { Camera, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Avatar } from "@/components/ui/primitives";

const MAX_SIDE = 720;

/** Downscale on the device so phone photos (often 5–12 MB) upload fast and fit the 3 MB limit. */
async function shrink(file: File): Promise<File> {
  if (!file.type.startsWith("image/")) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", 0.86));
    if (!blob || blob.type !== "image/webp") {
      const jpeg = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.86));
      return jpeg ? new File([jpeg], "photo.jpg", { type: "image/jpeg" }) : file;
    }
    return new File([blob], "photo.webp", { type: "image/webp" });
  } catch {
    return file; // HEIC on some browsers etc. — let the server validate
  }
}

export function PhotoPicker({ name, currentUrl, error }: { name: string; currentUrl: string | null; error?: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(currentUrl);
  const [removed, setRemoved] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => () => {
    if (preview?.startsWith("blob:")) URL.revokeObjectURL(preview);
  }, [preview]);

  const onPick = async (file: File | undefined) => {
    if (!file || !input.current) return;
    setBusy(true);
    const small = await shrink(file);
    try {
      const dt = new DataTransfer();
      dt.items.add(small);
      input.current.files = dt.files;
    } catch {
      /* older browsers keep the original file */
    }
    setPreview(URL.createObjectURL(small));
    setRemoved(false);
    setBusy(false);
  };

  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-[13px] font-medium">Photo</span>
      <div className="flex items-center gap-4">
        <div className="relative">
          {preview && !removed ? (
            // eslint-disable-next-line @next/next/no-img-element -- local blob or storage URL
            <img src={preview} alt="Selected photo preview" className="size-20 rounded-full object-cover ring-1 ring-line" />
          ) : (
            <Avatar name="?" size={80} />
          )}
          {busy ? <span className="absolute inset-0 grid place-items-center rounded-full bg-black/50 text-[11px]">…</span> : null}
        </div>
        <div className="flex flex-col gap-2">
          <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-full border border-line-strong bg-surface px-3.5 text-[13px] font-medium hover:bg-sunken">
            <Camera className="size-4" />
            {preview && !removed ? "Change photo" : "Upload photo"}
            <input
              ref={input}
              type="file"
              name={name}
              accept="image/jpeg,image/png,image/webp,image/*"
              className="sr-only"
              onChange={(e) => void onPick(e.target.files?.[0])}
            />
          </label>
          {preview && !removed ? (
            <button
              type="button"
              onClick={() => {
                setRemoved(true);
                if (input.current) input.current.value = "";
              }}
              className="inline-flex items-center gap-1.5 self-start text-[12.5px] text-ink-3 hover:text-danger"
            >
              <Trash2 className="size-3.5" /> Remove
            </button>
          ) : null}
        </div>
      </div>
      {removed ? <input type="hidden" name="removePhoto" value="on" /> : null}
      <p className={error ? "text-[12.5px] text-danger" : "text-[12.5px] text-ink-3"}>
        {error ?? "From your phone or computer. JPG, PNG or WebP; we resize it for you."}
      </p>
    </div>
  );
}
