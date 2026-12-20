'use client'
import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'

interface ProductGalleryProps {
  images: string[]
  title: string
}

export function ProductGallery({ images, title }: ProductGalleryProps) {
  const [selected, setSelected] = useState(0)
  const fallback = '/images/product-placeholder.jpg'

  const allImages = images.length > 0 ? images : [fallback]

  return (
    <div className="flex gap-4">
      {/* Thumbnails */}
      {allImages.length > 1 && (
        <div className="flex flex-col gap-3 w-20 flex-shrink-0">
          {allImages.map((src, i) => (
            <button
              key={i}
              onClick={() => setSelected(i)}
              className={`w-20 h-20 rounded-xl overflow-hidden border-2 transition-all ${
                selected === i
                  ? 'border-[var(--sf-primary)] shadow-md scale-105'
                  : 'border-transparent hover:border-gray-200'
              }`}
            >
              <img
                src={src}
                alt={`${title} view ${i + 1}`}
                className="w-full h-full object-cover"
              />
            </button>
          ))}
        </div>
      )}

      {/* Main image */}
      <div className="flex-1 relative aspect-square rounded-3xl overflow-hidden bg-[var(--sf-accent-light)]">
        <img
          src={allImages[selected]}
          alt={title}
          className="w-full h-full object-cover"
          onError={(e) => {
            const t = e.target as HTMLImageElement
            const box = t.parentElement!
            box.innerHTML = `
              <div class="w-full h-full flex flex-col items-center justify-center">
                <div class="text-9xl mb-4"><svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block;vertical-align:-0.125em"><path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/></svg></div>
                <p class="text-[var(--sf-primary-dark)] font-bold text-xl"></p>
              </div>
            `
            // The title is set as text, never as HTML.
            box.querySelector('p')!.textContent = title
          }}
        />

        {/* Navigation arrows */}
        {allImages.length > 1 && (
          <>
            <button
              onClick={() => setSelected((s) => (s - 1 + allImages.length) % allImages.length)}
              className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 bg-white/80 rounded-full flex items-center justify-center shadow-md hover:bg-white"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => setSelected((s) => (s + 1) % allImages.length)}
              className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 bg-white/80 rounded-full flex items-center justify-center shadow-md hover:bg-white"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </>
        )}

        {/* Dots */}
        {allImages.length > 1 && (
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-1.5">
            {allImages.map((_, i) => (
              <button
                key={i}
                onClick={() => setSelected(i)}
                className={`w-2 h-2 rounded-full transition-all ${
                  selected === i ? 'bg-[var(--sf-primary)] w-4' : 'bg-white/60'
                }`}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
