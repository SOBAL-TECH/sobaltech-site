"use client";

import * as React from "react";
import { ArrowLeft, ArrowRight, Maximize2 } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";

interface ProjectGalleryCarouselProps {
  title: string;
  images: string[];
}

export function ProjectGalleryCarousel({
  title,
  images,
}: ProjectGalleryCarouselProps) {
  const [activeIndex, setActiveIndex] = React.useState(0);
  const [viewerOpen, setViewerOpen] = React.useState(false);
  const touchStartX = React.useRef<number | null>(null);
  const totalImages = images.length;

  const previous = () => {
    setActiveIndex((index) => (index - 1 + totalImages) % totalImages);
  };

  const next = () => {
    setActiveIndex((index) => (index + 1) % totalImages);
  };

  React.useEffect(() => {
    if (!viewerOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "ArrowLeft") previous();
      if (event.key === "ArrowRight") next();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [viewerOpen]);

  const handleTouchStart = (event: React.TouchEvent) => {
    touchStartX.current = event.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (event: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const startX = touchStartX.current;
    const endX = event.changedTouches[0]?.clientX;
    touchStartX.current = null;
    if (endX === undefined) return;
    const distance = endX - startX;
    if (Math.abs(distance) < 40) return;
    if (distance > 0) previous();
    else next();
  };

  if (totalImages === 0) return null;

  return (
    <div className="space-y-4">
      <div
        className="group relative overflow-hidden rounded-2xl border border-border bg-muted shadow-sm"
        aria-roledescription="carousel"
        aria-label={`${title} project gallery`}
      >
        <div
          role="button"
          tabIndex={0}
          onClick={() => setViewerOpen(true)}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              setViewerOpen(true);
            }
          }}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          aria-label={`View ${title} image ${activeIndex + 1} full size`}
          className="group/image relative block aspect-video w-full cursor-zoom-in focus:outline-none focus:ring-2 focus:ring-inset focus:ring-indigo-500"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={images[activeIndex]}
            alt={`${title} screenshot ${activeIndex + 1} of ${totalImages}`}
            className="h-full w-full object-cover transition-opacity duration-300"
          />
          <Maximize2 className="absolute right-3 top-3 h-5 w-5 text-white opacity-0 drop-shadow transition-opacity group-hover/image:opacity-100" />
        </div>

        {totalImages > 1 && (
          <>
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                previous();
              }}
              aria-label="Previous project image"
              className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/30 bg-black/45 text-white opacity-100 shadow-lg backdrop-blur transition hover:bg-black/65 focus:outline-none focus:ring-2 focus:ring-white sm:opacity-0 sm:group-hover:opacity-100"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                next();
              }}
              aria-label="Next project image"
              className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/30 bg-black/45 text-white opacity-100 shadow-lg backdrop-blur transition hover:bg-black/65 focus:outline-none focus:ring-2 focus:ring-white sm:opacity-0 sm:group-hover:opacity-100"
            >
              <ArrowRight className="h-4 w-4" />
            </button>

            <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-black/45 px-3 py-2 backdrop-blur">
              {images.map((image, index) => (
                <button
                  key={`${image}-${index}`}
                  type="button"
                  onClick={() => setActiveIndex(index)}
                  aria-label={`Show project image ${index + 1}`}
                  aria-current={index === activeIndex}
                  className={cn(
                    "h-1.5 rounded-full transition-all focus:outline-none focus:ring-2 focus:ring-white",
                    index === activeIndex
                      ? "w-6 bg-white"
                      : "w-1.5 bg-white/55 hover:bg-white/85",
                  )}
                />
              ))}
            </div>
          </>
        )}
      </div>

      {totalImages > 1 && (
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
          {images.map((image, index) => (
            <button
              key={`${image}-thumbnail-${index}`}
              type="button"
              onClick={() => setActiveIndex(index)}
              aria-label={`Show project image ${index + 1}`}
              aria-current={index === activeIndex}
              className={cn(
                "aspect-video overflow-hidden rounded-lg border-2 bg-muted transition focus:outline-none focus:ring-2 focus:ring-indigo-500",
                index === activeIndex
                  ? "border-indigo-500 ring-2 ring-indigo-500/20"
                  : "border-transparent opacity-70 hover:border-border hover:opacity-100",
              )}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={image}
                alt=""
                className="h-full w-full object-cover"
                loading="lazy"
              />
            </button>
          ))}
        </div>
      )}

      <Dialog open={viewerOpen} onOpenChange={setViewerOpen}>
        <DialogContent
          className="max-w-[96vw] border-0 bg-black/95 p-2 text-white sm:max-w-6xl"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          <DialogTitle className="sr-only">
            {title} image {activeIndex + 1} of {totalImages}
          </DialogTitle>
          <div className="relative flex min-h-[60vh] items-center justify-center sm:min-h-[75vh]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={images[activeIndex]}
              alt={`${title} full-size screenshot ${activeIndex + 1} of ${totalImages}`}
              className="max-h-[80vh] max-w-full object-contain"
            />
            {totalImages > 1 && (
              <>
                <button
                  type="button"
                  onClick={previous}
                  aria-label="Previous full-size project image"
                  className="absolute left-2 flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur hover:bg-white/25 focus:outline-none focus:ring-2 focus:ring-white sm:left-4"
                >
                  <ArrowLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={next}
                  aria-label="Next full-size project image"
                  className="absolute right-2 flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur hover:bg-white/25 focus:outline-none focus:ring-2 focus:ring-white sm:right-4"
                >
                  <ArrowRight className="h-5 w-5" />
                </button>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
