"use client";

import React, { useEffect, useRef, useState } from "react";
import { Loader2, RotateCcw, UploadCloud, X, ZoomIn } from "lucide-react";

interface ImageCropperModalProps
{
  isOpen: boolean;
  initialFile: File | null;
  initialImageUrl: string | null;
  memberName?: string;
  onClose: () => void;
  onCroppedUrl: (uploadedUrl: string) => void;
}

const PREVIEW_WIDTH = 264;
const PREVIEW_HEIGHT = 360;
const OUTPUT_WIDTH = 660;
const OUTPUT_HEIGHT = 900;

export default function ImageCropperModal({
  isOpen,
  initialFile,
  initialImageUrl,
  memberName,
  onClose,
  onCroppedUrl
}: ImageCropperModalProps)
{
  const imgRef = useRef<HTMLImageElement | null>(null);
  const dragStartRef = useRef<{ x: number; y: number; offsetX: number; offsetY: number } | null>(null);

  const [srcUrl, setSrcUrl] = useState<string | null>(null);
  const [loadingSource, setLoadingSource] = useState(false);
  const [naturalSize, setNaturalSize] = useState<{ w: number; h: number } | null>(null);
  const [zoom, setZoom] = useState<number>(1);
  const [offset, setOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [uploading, setUploading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() =>
  {
    if (!isOpen)
    {
      return;
    }

    let revokedUrl: string | null = null;
    let active = true;

    const prepareSource = async () =>
    {
      setErrorMessage(null);
      setNaturalSize(null);
      setZoom(1);
      setOffset({ x: 0, y: 0 });

      if (initialFile)
      {
        const objectUrl = URL.createObjectURL(initialFile);
        revokedUrl = objectUrl;
        if (active)
        {
          setSrcUrl(objectUrl);
        }
        return;
      }

      if (initialImageUrl)
      {
        setLoadingSource(true);
        try
        {
          const isCloudinary = initialImageUrl.startsWith("https://res.cloudinary.com/");
          const fetchTarget = isCloudinary
            ? `/api/admin/fetch-image?url=${encodeURIComponent(initialImageUrl)}`
            : initialImageUrl;
          const res = await fetch(fetchTarget);
          if (!res.ok)
          {
            throw new Error("Unable to load existing photo for cropping.");
          }
          const blob = await res.blob();
          const objectUrl = URL.createObjectURL(blob);
          revokedUrl = objectUrl;
          if (active)
          {
            setSrcUrl(objectUrl);
          }
        }
        catch (err)
        {
          if (active)
          {
            setErrorMessage(
              err instanceof Error ? err.message : "Could not load photo. Upload a local file instead."
            );
            setSrcUrl(null);
          }
        }
        finally
        {
          if (active)
          {
            setLoadingSource(false);
          }
        }
      }
    };

    prepareSource();

    return () =>
    {
      active = false;
      if (revokedUrl)
      {
        URL.revokeObjectURL(revokedUrl);
      }
    };
  }, [isOpen, initialFile, initialImageUrl]);

  if (!isOpen)
  {
    return null;
  }

  const baseScale = naturalSize
    ? Math.max(PREVIEW_WIDTH / naturalSize.w, PREVIEW_HEIGHT / naturalSize.h)
    : 1;
  const effectiveScale = baseScale * zoom;
  const renderedWidth = naturalSize ? naturalSize.w * effectiveScale : PREVIEW_WIDTH;
  const renderedHeight = naturalSize ? naturalSize.h * effectiveScale : PREVIEW_HEIGHT;

  const clampOffset = (nextX: number, nextY: number, scaleMult = zoom) =>
  {
    if (!naturalSize)
    {
      return { x: 0, y: 0 };
    }
    const w = naturalSize.w * baseScale * scaleMult;
    const h = naturalSize.h * baseScale * scaleMult;
    const maxX = Math.max(0, (w - PREVIEW_WIDTH) / 2);
    const maxY = Math.max(0, (h - PREVIEW_HEIGHT) / 2);
    return (
    {
      x: Math.min(maxX, Math.max(-maxX, nextX)),
      y: Math.min(maxY, Math.max(-maxY, nextY))
    });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) =>
  {
    if (!naturalSize || uploading)
    {
      return;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      offsetX: offset.x,
      offsetY: offset.y
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) =>
  {
    const drag = dragStartRef.current;
    if (!drag)
    {
      return;
    }
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    setOffset(clampOffset(drag.offsetX + dx, drag.offsetY + dy));
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) =>
  {
    if (dragStartRef.current)
    {
      try
      {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
      catch
      {
      }
      dragStartRef.current = null;
    }
  };

  const handleZoomChange = (nextZoom: number) =>
  {
    setZoom(nextZoom);
    setOffset((prev) => clampOffset(prev.x, prev.y, nextZoom));
  };

  const handleSaveCrop = async () =>
  {
    const imageEl = imgRef.current;
    if (!imageEl || !naturalSize)
    {
      return;
    }

    setUploading(true);
    setErrorMessage(null);

    try
    {
      const canvas = document.createElement("canvas");
      canvas.width = OUTPUT_WIDTH;
      canvas.height = OUTPUT_HEIGHT;

      const ctx = canvas.getContext("2d");
      if (!ctx)
      {
        throw new Error("Canvas context unavailable.");
      }

      ctx.fillStyle = "#0a0a0a";
      ctx.fillRect(0, 0, OUTPUT_WIDTH, OUTPUT_HEIGHT);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";

      const ratio = OUTPUT_WIDTH / PREVIEW_WIDTH;
      const drawWidth = renderedWidth * ratio;
      const drawHeight = renderedHeight * ratio;
      const drawX = (OUTPUT_WIDTH - drawWidth) / 2 + offset.x * ratio;
      const drawY = (OUTPUT_HEIGHT - drawHeight) / 2 + offset.y * ratio;

      ctx.drawImage(imageEl, drawX, drawY, drawWidth, drawHeight);

      const blob = await new Promise<Blob | null>((resolve) =>
      {
        canvas.toBlob((out) => resolve(out), "image/jpeg", 0.92);
      });

      if (!blob)
      {
        throw new Error("Failed to render cropped image.");
      }

      const safeBase = (memberName || "member")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "_")
        .replace(/^_+|_+$/g, "");
      const file = new File([blob], `${safeBase || "member"}_card.jpg`, { type: "image/jpeg" });

      const formData = new FormData();
      formData.append("file", file);
      formData.append("folder", "csc_team");

      const res = await fetch("/api/upload", { method: "POST", body: formData });
      const json = await res.json();

      if (!res.ok || !json.url)
      {
        throw new Error(json.error || "Upload failed");
      }

      onCroppedUrl(json.url);
      onClose();
    }
    catch (err)
    {
      setErrorMessage(err instanceof Error ? err.message : "Failed to save cropped image.");
    }
    finally
    {
      setUploading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="w-full max-w-md rounded-2xl border border-zinc-800 bg-[#12141c] p-5 shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
          <div>
            <h3 className="text-sm font-bold text-white">Crop Team Card Photo</h3>
            <p className="text-[11px] font-mono text-zinc-400">
              Drag to position face inside card frame (11:15 ratio)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={uploading}
            className="text-zinc-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-col items-center gap-3">
          <div
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            style={{ width: PREVIEW_WIDTH, height: PREVIEW_HEIGHT }}
            className="relative overflow-hidden rounded-2xl border border-[#ff7900]/50 bg-black select-none touch-none cursor-grab active:cursor-grabbing"
          >
            {loadingSource && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-xs font-mono text-zinc-400">
                <Loader2 className="w-5 h-5 animate-spin text-[#ff7900]" />
                <span>Loading photo...</span>
              </div>
            )}

            {srcUrl && (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                ref={imgRef}
                src={srcUrl}
                alt="Crop preview"
                draggable={false}
                onLoad={(e) =>
                {
                  const img = e.currentTarget;
                  setNaturalSize({ w: img.naturalWidth, h: img.naturalHeight });
                }}
                style={
                {
                  width: renderedWidth,
                  height: renderedHeight,
                  left: (PREVIEW_WIDTH - renderedWidth) / 2 + offset.x,
                  top: (PREVIEW_HEIGHT - renderedHeight) / 2 + offset.y
                }}
                className="absolute max-w-none max-h-none pointer-events-none select-none"
              />
            )}

            <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/85 via-black/40 to-transparent pointer-events-none flex items-end p-3">
              <span className="text-[10px] font-mono text-zinc-300/80 uppercase tracking-wider">
                Name &amp; Designation Overlay Zone
              </span>
            </div>
          </div>

          <div className="w-full max-w-[264px] flex items-center gap-2.5">
            <ZoomIn className="w-4 h-4 text-[#ff7900] shrink-0" />
            <input
              type="range"
              min={1}
              max={3}
              step={0.05}
              value={zoom}
              onChange={(e) => handleZoomChange(Number.parseFloat(e.target.value))}
              className="flex-1 accent-[#ff7900] cursor-pointer"
            />
            <button
              type="button"
              onClick={() =>
              {
                setZoom(1);
                setOffset({ x: 0, y: 0 });
              }}
              title="Reset crop"
              className="p-1.5 rounded-lg border border-zinc-800 text-zinc-400 hover:text-white cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {errorMessage && (
          <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
            {errorMessage}
          </div>
        )}

        <div className="flex items-center justify-end gap-2.5 border-t border-zinc-800 pt-3">
          <button
            type="button"
            onClick={onClose}
            disabled={uploading}
            className="rounded-lg border border-zinc-700 px-4 py-2 text-xs font-mono text-zinc-300 hover:text-white cursor-pointer disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSaveCrop}
            disabled={uploading || !naturalSize}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#ff7900] px-4 py-2 text-xs font-bold text-black hover:bg-[#ff8f2b] cursor-pointer disabled:opacity-50"
          >
            {uploading ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Uploading...</span>
              </>
            ) : (
              <>
                <UploadCloud className="w-3.5 h-3.5" />
                <span>Crop &amp; Upload</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
