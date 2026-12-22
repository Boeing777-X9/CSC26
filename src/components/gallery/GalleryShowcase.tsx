"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { PhotoWheel, type WheelPhoto } from "@/components/ui/photo-wheel";

const GALLERY_PHOTOS: WheelPhoto[] = Array.from({ length: 21 }, (_, i) => ({
  src: `/gallery/img-${i + 1}.webp`,
  alt: `Cyber Space Club moment ${i + 1}`,
}));

function shufflePhotos(list: WheelPhoto[]): WheelPhoto[] {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function GalleryShowcase() {
  const [photos, setPhotos] = useState<WheelPhoto[]>(GALLERY_PHOTOS);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  useEffect(() => {
    setPhotos(shufflePhotos(GALLERY_PHOTOS));
  }, []);

  useEffect(() => {
    if (activeIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActiveIndex(null);
      if (e.key === "ArrowRight") {
        setActiveIndex((prev) => (prev === null ? null : (prev + 1) % photos.length));
      }
      if (e.key === "ArrowLeft") {
        setActiveIndex((prev) =>
          prev === null ? null : (prev - 1 + photos.length) % photos.length,
        );
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeIndex, photos.length]);

  const activePhoto = activeIndex !== null ? photos[activeIndex] : null;

  return (
    <>
      <PhotoWheel
        items={photos}
        speed={1.2}
        drift={7}
        onPhotoClick={(_, index) => setActiveIndex(index)}
      >
        <header className="pointer-events-none relative z-10 px-[4vw] pt-[max(76px,14svh)] lg:pt-[max(72px,14svh)]">
          <h1 className="text-[clamp(1.75rem,4.6vw,4.75rem)] leading-[1] font-medium tracking-[-0.035em]">
            <span className="block">Screenshots from</span>
            <span className="block text-[#ff7900]/90">the real world</span>
          </h1>
        </header>
      </PhotoWheel>

      {activePhoto && activeIndex !== null && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 backdrop-blur-md"
          onClick={() => setActiveIndex(null)}
          role="dialog"
          aria-modal="true"
          aria-label={activePhoto.alt}
        >
          <button
            type="button"
            onClick={() => setActiveIndex(null)}
            aria-label="Close photo"
            className="absolute top-4 right-4 sm:top-5 sm:right-5 z-10 flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-black/80 text-white transition hover:border-[#ff7900] hover:text-[#ff7900] cursor-pointer touch-manipulation"
          >
            <X className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setActiveIndex((activeIndex - 1 + photos.length) % photos.length);
            }}
            aria-label="Previous photo"
            className="absolute left-3 sm:left-6 bottom-6 sm:bottom-auto z-10 flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-black/80 text-white transition hover:border-[#ff7900] hover:text-[#ff7900] cursor-pointer touch-manipulation"
          >
            <ChevronLeft className="h-6 w-6" />
          </button>

          <div
            className="relative flex max-h-[85vh] max-w-[90vw] flex-col items-center"
            onClick={(e) => e.stopPropagation()}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={activePhoto.fullSrc ?? activePhoto.src}
              alt={activePhoto.alt}
              className="max-h-[80vh] max-w-full rounded-xl border border-white/10 object-contain shadow-2xl"
            />
            <div className="mt-3 flex items-center gap-3 text-xs font-mono text-zinc-400">
              <span>{activePhoto.alt}</span>
              <span className="text-[#ff7900]">
                {activeIndex + 1} / {photos.length}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setActiveIndex((activeIndex + 1) % photos.length);
            }}
            aria-label="Next photo"
            className="absolute right-3 sm:right-6 bottom-6 sm:bottom-auto z-10 flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-black/80 text-white transition hover:border-[#ff7900] hover:text-[#ff7900] cursor-pointer touch-manipulation"
          >
            <ChevronRight className="h-6 w-6" />
          </button>
        </div>
      )}
    </>
  );
}
