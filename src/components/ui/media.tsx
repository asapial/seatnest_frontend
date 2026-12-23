/* eslint-disable @next/next/no-img-element -- listing photos are arbitrary user-supplied URLs */
"use client";

import { useState } from "react";
import { BedDouble } from "lucide-react";
import { cn, initials } from "@/lib/utils";

const AVATAR_SIZES = {
  xs: "h-7 w-7 text-[10px]",
  sm: "h-9 w-9 text-xs",
  md: "h-10 w-10 text-sm",
  lg: "h-14 w-14 text-base",
  xl: "h-20 w-20 text-xl",
} as const;

export type AvatarSize = keyof typeof AVATAR_SIZES;

export function Avatar({
  name,
  src,
  size = "md",
  className,
}: {
  name: string;
  src?: string | null;
  size?: AvatarSize;
  className?: string;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showImage = Boolean(src) && failedSrc !== src;

  return (
    <span
      className={cn(
        "relative inline-grid shrink-0 place-items-center overflow-hidden rounded-full bg-mist font-semibold text-pine",
        AVATAR_SIZES[size],
        className,
      )}
    >
      {showImage && src ? (
        <img
          src={src}
          alt={name}
          loading="lazy"
          onError={() => setFailedSrc(src)}
          className="h-full w-full object-cover"
        />
      ) : (
        <span aria-label={name} role="img">
          {initials(name)}
        </span>
      )}
    </span>
  );
}

export function SmartImage({
  src,
  alt,
  className,
  imgClassName,
}: {
  src?: string | null;
  alt: string;
  className?: string;
  imgClassName?: string;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showImage = Boolean(src) && failedSrc !== src;

  return (
    <div className={cn("relative overflow-hidden bg-mist", className)}>
      {showImage && src ? (
        <img
          src={src}
          alt={alt}
          loading="lazy"
          onError={() => setFailedSrc(src)}
          className={cn("h-full w-full object-cover", imgClassName)}
        />
      ) : (
        <div
          role="img"
          aria-label={alt}
          className="dot-grid flex h-full w-full items-center justify-center bg-mist text-pine/55"
        >
          <BedDouble className="h-8 w-8" aria-hidden />
        </div>
      )}
    </div>
  );
}
