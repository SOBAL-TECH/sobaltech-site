"use client";

import * as React from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface ProjectGalleryCarouselProps {
  title: string;
  images: string[];
}

export function ProjectGalleryCarousel({
  title,
  images,
}: ProjectGalleryCarouselProps) {
  const [activeIndex, setActiveIndex] = React.useState(0);
  const totalImages = images.length;

  if (totalImages === 0) return null;

  const previous = () => {
    setActiveIndex((index) => (index - 1 + totalImages) % totalImages);
  };

  const next = () => {
    setActiveIndex((index) => (index + 1) % totalImages);
  };

  return (
    <div className="space-y-4">
      <div
        className="group relative overflow-hidden rounded-2xl border border-border bg-muted shadow-sm"
        aria-roledescription="carousel"
        aria-label={`${title} project gallery`}
      >
        <div className="aspect-video">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={images[activeIndex]}
            alt={`${title} screenshot ${activeIndex + 1} of ${totalImages}`}
            className="h-full w-full object-cover transition-opacity duration-300"
          />
        </div>

        {totalImages > 1 && (
          <>
            <button
              type="button"
              onClick={previous}
              aria-label="Previous project image"
              className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/30 bg-black/45 text-white opacity-100 shadow-lg backdrop-blur transition hover:bg-black/65 focus:outline-none focus:ring-2 focus:ring-white sm:opacity-0 sm:group-hover:opacity-100"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={next}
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
    </div>
  );
}
