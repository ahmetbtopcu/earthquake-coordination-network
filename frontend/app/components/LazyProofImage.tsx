"use client";

import { useState } from "react";

type Props = {
  src: string;
  alt?: string;
  className?: string;
};

/**
 * Kanıt fotoğrafı: önce 2–3 KB bulanık placeholder, "Görseli yükle" ile tam boyut.
 */
export default function LazyProofImage({ src, alt = "Teslimat kanıtı", className = "" }: Props) {
  const [loaded, setLoaded] = useState(false);

  if (!src) return null;

  return (
    <div className={`relative ${className}`}>
      {!loaded ? (
        <div className="flex flex-col items-center justify-center rounded-lg bg-cyan-900/50 min-h-[80px] p-3">
          <span className="text-xs text-zinc-500 dark:text-zinc-400 mb-2">Önizleme yok (veri tasarrufu)</span>
          <button
            type="button"
            onClick={() => setLoaded(true)}
            className="text-sm font-medium text-blue-600 dark:text-blue-400 hover:underline"
          >
            Görseli yükle
          </button>
        </div>
      ) : (
        <img
          src={src}
          alt={alt}
          className="max-w-full h-auto rounded-lg border border-cyan-700/50"
          loading="lazy"
        />
      )}
    </div>
  );
}
