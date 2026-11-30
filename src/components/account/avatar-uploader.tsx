"use client";

import { Camera, Loader2, Trash2 } from "lucide-react";
import { useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { Avatar } from "@/components/ui/primitives";
import { updateMyAvatar } from "@/modules/identity/presentation/actions";

const SIZE = 320;

/** Reads an image file, centre-crops it square and returns a 320×320 JPEG data URL. */
async function toSquareJpeg(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("That file isn't an image we can read."));
      el.src = url;
    });
    const side = Math.min(img.naturalWidth, img.naturalHeight);
    const canvas = document.createElement("canvas");
    canvas.width = SIZE;
    canvas.height = SIZE;
    const ctx = canvas.getContext("2d")!;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, SIZE, SIZE);
    return canvas.toDataURL("image/jpeg", 0.85);
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Profile photo with a camera button to change it and a small remove action. */
export function AvatarUploader({ name, src }: { name: string; src: string | null }) {
  const input = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(src);
  const [pending, start] = useTransition();

  function save(value: string, previous: string | null) {
    start(async () => {
      const res = await updateMyAvatar({ avatar: value });
      if (res.ok) toast.success(res.message ?? "Saved");
      else {
        setPreview(previous);
        toast.error(res.error.message);
      }
    });
  }

  async function onPick(file: File | undefined) {
    if (!file) return;
    if (!file.type.startsWith("image/")) return toast.error("Choose a photo (JPG, PNG or WebP).");
    if (file.size > 15 * 1024 * 1024) return toast.error("That photo is over 15 MB. Choose a smaller one.");
    try {
      const data = await toSquareJpeg(file);
      const previous = preview;
      setPreview(data);
      save(data, previous);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't read that photo.");
    }
  }

  return (
    <div className="relative shrink-0">
      <div className="rounded-full p-[3px] ring-2 ring-gold-light/70">
        <Avatar name={name} src={preview} size={72} className="!bg-[#fbfaf6] !text-[#173a20]" />
      </div>
      {pending ? (
        <span className="absolute inset-[3px] grid place-items-center rounded-full bg-black/45">
          <Loader2 className="size-5 animate-spin text-white" />
        </span>
      ) : null}
      <button
        type="button"
        onClick={() => input.current?.click()}
        disabled={pending}
        aria-label={preview ? "Change photo" : "Add a photo"}
        className="absolute -bottom-0.5 -right-0.5 grid size-8 place-items-center rounded-full bg-[radial-gradient(circle_at_35%_30%,#ffffff,#f1e7cf)] text-[#173a20] shadow-[0_4px_10px_rgb(0_0_0/0.35)] ring-2 ring-gold-light transition-transform hover:scale-105 disabled:opacity-60"
      >
        <Camera className="size-4" />
      </button>
      {preview && !pending ? (
        <button
          type="button"
          onClick={() => {
            const previous = preview;
            setPreview(null);
            save("", previous);
          }}
          aria-label="Remove photo"
          className="absolute -left-1 -top-1 grid size-6 place-items-center rounded-full bg-black/40 text-white backdrop-blur transition-colors hover:bg-danger"
        >
          <Trash2 className="size-3" />
        </button>
      ) : null}
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        tabIndex={-1}
        onChange={(e) => {
          onPick(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
    </div>
  );
}
