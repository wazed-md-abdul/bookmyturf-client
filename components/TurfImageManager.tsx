"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiFetch, ApiError } from "@/lib/api";
import { queryKeys } from "@/lib/queryKeys";
import type { Turf, TurfImage } from "@/lib/types";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

/**
 * Owner gallery manager backed by Cloudinary (auto-converted to WebP).
 * Supports multi-file upload, deletion, drag-and-drop reordering, and quick
 * button reordering (Move Left, Move Right, Make #1 Cover).
 */
export function TurfImageManager({
  turf,
  onClose,
}: {
  turf: Turf | null;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [images, setImages] = useState<TurfImage[]>([]);
  const [draggedId, setDraggedId] = useState<number | null>(null);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setImages(turf?.images ?? []);
    setMessage(null);
    setError(null);
    setDraggedId(null);
  }, [turf]);

  const invalidateAll = () => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.owner.turfs });
    void queryClient.invalidateQueries({ queryKey: queryKeys.turfs.all });
    void queryClient.invalidateQueries({ queryKey: queryKeys.admin.turfs });
  };

  const reorderMutation = useMutation({
    mutationFn: (imageIds: number[]) =>
      apiFetch<{ images: TurfImage[] }>(`/turfs/${turf!.id}/images/reorder`, {
        method: "PATCH",
        body: JSON.stringify({ imageIds }),
      }),
    onMutate: () => {
      setError(null);
      setMessage(null);
    },
    onSuccess: (res) => {
      setImages(res.images);
      setMessage("Image order saved! Photo #1 is now the cover.");
      invalidateAll();
    },
    onError: (err) => {
      setError(
        err instanceof ApiError ? err.message : "Could not reorder images."
      );
      setImages(turf?.images ?? []);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (imageId: number) =>
      apiFetch<{ images: TurfImage[] }>(`/turfs/${turf!.id}/images/${imageId}`, {
        method: "DELETE",
      }),
    onMutate: () => {
      setError(null);
      setMessage(null);
    },
    onSuccess: (res) => {
      setImages(res.images);
      setMessage("Image removed.");
      invalidateAll();
    },
    onError: (err) => {
      setError(
        err instanceof ApiError ? err.message : "Could not delete image."
      );
    },
  });

  async function handleUpload(e: ChangeEvent<HTMLInputElement>) {
    if (!turf) return;
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;

    setError(null);
    setMessage(null);

    if (files.length > 10) {
      setError("Please upload up to 10 images at a time.");
      e.target.value = "";
      return;
    }

    const formData = new FormData();
    for (const file of files) {
      if (!file.type.startsWith("image/")) {
        setError("Only image files (JPG, PNG, WebP, GIF, AVIF) are allowed.");
        e.target.value = "";
        return;
      }
      if (file.size > 10 * 1024 * 1024) {
        setError(`"${file.name}" is larger than 10 MB.`);
        e.target.value = "";
        return;
      }
      formData.append("images", file);
    }

    setUploading(true);
    try {
      const response = await fetch(`/api/turfs/${turf.id}/images`, {
        method: "POST",
        body: formData,
        credentials: "include",
      });
      const data = (await response.json().catch(() => ({}))) as {
        images?: TurfImage[];
        error?: string;
      };
      if (!response.ok) {
        throw new Error(data.error || "Could not upload images.");
      }
      if (data.images) {
        setImages(data.images);
      }
      setMessage(
        `${files.length} image${files.length === 1 ? "" : "s"} uploaded and converted to WebP!`
      );
      invalidateAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  function applyOrder(nextList: TurfImage[]) {
    setImages(nextList);
    reorderMutation.mutate(nextList.map((img) => img.id));
  }

  function moveIndex(fromIndex: number, toIndex: number) {
    if (
      fromIndex === toIndex ||
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= images.length ||
      toIndex >= images.length
    ) {
      return;
    }
    const next = [...images];
    const [moved] = next.splice(fromIndex, 1);
    if (!moved) return;
    next.splice(toIndex, 0, moved);
    applyOrder(next);
  }

  function handleDrop(targetId: number) {
    if (draggedId === null || draggedId === targetId) {
      setDraggedId(null);
      return;
    }
    const fromIndex = images.findIndex((i) => i.id === draggedId);
    const toIndex = images.findIndex((i) => i.id === targetId);
    setDraggedId(null);
    moveIndex(fromIndex, toIndex);
  }

  const busy = uploading || reorderMutation.isPending || deleteMutation.isPending;

  return (
    <Dialog
      open={Boolean(turf)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Manage photos · {turf?.name}</DialogTitle>
          <DialogDescription>
            Upload multiple turf photos (automatically converted to WebP). Drag
            photos or use the buttons to reorder — photo <strong>#1</strong> is
            used as the cover image across the site.
          </DialogDescription>
        </DialogHeader>

        {/* Upload bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#1d2f27] bg-[#050b09] p-4">
          <div className="text-xs text-[#8da397]">
            JPG, PNG, WebP, GIF, or AVIF · Up to 10 files · Max 10 MB each
          </div>
          <div>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
              onChange={handleUpload}
              className="hidden"
            />
            <Button
              type="button"
              disabled={busy}
              onClick={() => fileInputRef.current?.click()}
            >
              {uploading ? "Uploading to Cloudinary..." : "Upload photos"}
            </Button>
          </div>
        </div>

        {message && (
          <div className="rounded-xl border border-[#c8ff4d]/40 bg-[#c8ff4d]/10 px-4 py-2.5 text-sm text-[#eef5ef]">
            {message}
          </div>
        )}
        {error && (
          <div
            role="alert"
            className="rounded-xl border border-red-400/35 bg-[#120b0b] px-4 py-2.5 text-sm text-red-200"
          >
            {error}
          </div>
        )}

        {/* Ordered Gallery Grid */}
        {images.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#1d2f27] bg-[#050b09] p-10 text-center text-sm text-[#8da397]">
            No photos uploaded yet. Click <strong>Upload photos</strong> above to
            add images of your pitch.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {images.map((img, index) => (
              <div
                key={img.id}
                draggable={!busy}
                onDragStart={() => setDraggedId(img.id)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => handleDrop(img.id)}
                onDragEnd={() => setDraggedId(null)}
                className={`rounded-2xl border bg-[#050b09] overflow-hidden transition-colors cursor-grab active:cursor-grabbing ${
                  index === 0
                    ? "border-[#c8ff4d]"
                    : draggedId === img.id
                      ? "border-[#fff4cf] opacity-70"
                      : "border-[#1d2f27]"
                }`}
              >
                <div className="relative h-40 w-full bg-[#0c1713]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={img.url}
                    alt={`${turf?.name || "Turf"} photo ${index + 1}`}
                    className="h-full w-full object-cover pointer-events-none"
                  />
                  <span
                    className={`absolute top-2.5 left-2.5 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                      index === 0
                        ? "bg-[#c8ff4d] text-[#081200]"
                        : "bg-[#050b09]/85 text-[#eef5ef] border border-[#1d2f27]"
                    }`}
                  >
                    {index === 0 ? "#1 Cover" : `#${index + 1}`}
                  </span>
                </div>

                <div className="p-2.5 space-y-2">
                  <div className="flex items-center gap-1.5">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={busy || index === 0}
                      onClick={() => moveIndex(index, index - 1)}
                      className="flex-1 h-8 text-xs px-2"
                      aria-label={`Move photo ${index + 1} left`}
                    >
                      ←
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={busy || index === images.length - 1}
                      onClick={() => moveIndex(index, index + 1)}
                      className="flex-1 h-8 text-xs px-2"
                      aria-label={`Move photo ${index + 1} right`}
                    >
                      →
                    </Button>
                    {index > 0 && (
                      <Button
                        type="button"
                        size="sm"
                        disabled={busy}
                        onClick={() => moveIndex(index, 0)}
                        className="h-8 text-[11px] px-2.5"
                      >
                        Make #1
                      </Button>
                    )}
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="destructive"
                    disabled={busy}
                    onClick={() => deleteMutation.mutate(img.id)}
                    className="w-full h-8 text-xs"
                  >
                    Remove
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
