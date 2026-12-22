"use client";

import React, { useEffect, useRef, useState } from "react";
import { Eye, EyeOff, Loader2, RotateCcw, UploadCloud, X, ZoomIn } from "lucide-react";

interface ImageCropperModalProps
{
  isOpen: boolean;
  initialFile: File | null;
  initialImageUrl: string | null;
  memberName?: string;
  memberPost?: string;
  memberSince?: string;
  linkedin?: string;
  github?: string;
  instagram?: string;
  onClose: () => void;
  onCroppedUrl: (uploadedUrl: string) => void;
}

const PREVIEW_WIDTH = 264;
const PREVIEW_HEIGHT = 360;
const OUTPUT_WIDTH = 660;
const OUTPUT_HEIGHT = 900;

const PreviewLinkedInIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
    <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
  </svg>
);

const PreviewGitHubIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
  </svg>
);

const PreviewInstagramIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.07M12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z" />
  </svg>
);

export default function ImageCropperModal({
  isOpen,
  initialFile,
  initialImageUrl,
  memberName,
  memberPost,
  memberSince,
  linkedin,
  github,
  instagram,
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
  const [showOverlay, setShowOverlay] = useState<boolean>(true);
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

  const hasLinks = Boolean(linkedin?.trim() || github?.trim() || instagram?.trim());

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="w-full max-w-md my-auto rounded-2xl border border-zinc-800 bg-[#12141c] p-5 shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
          <div>
            <h3 className="text-sm font-bold text-white">Crop &amp; Live Card Preview</h3>
            <p className="text-[11px] font-mono text-zinc-400">
              Drag &amp; zoom to see how the card looks on /teams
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
            className="relative overflow-hidden rounded-2xl border border-white/25 bg-black select-none touch-none cursor-grab active:cursor-grabbing flex flex-col justify-end shadow-xl"
          >
            {loadingSource && (
              <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-2 bg-black/80 text-xs font-mono text-zinc-400">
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

            {showOverlay && (
              <>
                <div className="absolute inset-0 bg-gradient-to-t from-black via-black/60 to-transparent pointer-events-none" />
                <div className="relative z-20 p-5 space-y-1 text-left pointer-events-none">
                  <div className="text-lg font-bold text-white leading-tight drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]">
                    {memberName?.trim() || "Member Name"}
                  </div>
                  <div className="w-9 h-[2px] bg-gradient-to-r from-[#ff7900] to-amber-300 rounded-full" />
                  <div className="text-[11px] uppercase tracking-widest text-slate-300 font-mono">
                    {memberPost?.trim() || "DESIGNATION"}
                  </div>

                  {(hasLinks || memberSince?.trim()) && (
                    <div className="flex items-center justify-between gap-2 pt-2">
                      {hasLinks && (
                        <div className="flex gap-2">
                          {linkedin?.trim() && (
                            <span className="inline-flex items-center justify-center p-1.5 rounded-md bg-white/15 text-white border border-white/10">
                              <PreviewLinkedInIcon />
                            </span>
                          )}
                          {github?.trim() && (
                            <span className="inline-flex items-center justify-center p-1.5 rounded-md bg-white/15 text-white border border-white/10">
                              <PreviewGitHubIcon />
                            </span>
                          )}
                          {instagram?.trim() && (
                            <span className="inline-flex items-center justify-center p-1.5 rounded-md bg-white/15 text-white border border-white/10">
                              <PreviewInstagramIcon />
                            </span>
                          )}
                        </div>
                      )}
                      {memberSince?.trim() && (
                        <span className="ml-auto text-[10px] font-mono uppercase tracking-wider text-zinc-400/80 whitespace-nowrap">
                          Since {memberSince.trim()}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>

          <div className="w-full max-w-[264px] space-y-2">
            <div className="flex items-center gap-2.5">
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

            <button
              type="button"
              onClick={() => setShowOverlay((prev) => !prev)}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-zinc-800 bg-black/40 py-1.5 text-[11px] font-mono text-zinc-300 hover:border-zinc-600 hover:text-white cursor-pointer"
            >
              {showOverlay ? <EyeOff className="w-3.5 h-3.5 text-[#ff7900]" /> : <Eye className="w-3.5 h-3.5 text-[#ff7900]" />}
              <span>{showOverlay ? "Hide /teams Overlay" : "Show /teams Overlay"}</span>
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
