import { useState } from 'react'

export function PhotoGallery({ photos = [] }) {
  const [lightboxIndex, setLightboxIndex] = useState(null)

  if (!photos.length) {
    return (
      <div className="h-72 bg-gray-100 rounded-xl flex items-center justify-center text-gray-300">
        <svg className="h-16 w-16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M3 9.75L12 3l9 6.75V21H3V9.75z" />
        </svg>
      </div>
    )
  }

  const [main, ...thumbs] = photos

  return (
    <>
      <div className="grid grid-cols-4 gap-2 rounded-xl overflow-hidden">
        <button
          className="col-span-4 md:col-span-3 h-64 md:h-80 overflow-hidden"
          onClick={() => setLightboxIndex(0)}
        >
          <img src={main} alt="Property photo 1" className="h-full w-full object-cover hover:scale-105 transition-transform duration-300" loading="eager" />
        </button>
        {thumbs.slice(0, 3).length > 0 && (
          <div className="hidden md:flex flex-col gap-2">
            {thumbs.slice(0, 3).map((url, i) => (
              <button key={url} className="flex-1 overflow-hidden relative" onClick={() => setLightboxIndex(i + 1)}>
                <img src={url} alt={`Property photo ${i + 2}`} className="h-full w-full object-cover hover:scale-105 transition-transform duration-300" loading="lazy" />
                {i === 2 && thumbs.length > 3 && (
                  <div className="absolute inset-0 bg-black/50 flex items-center justify-center text-white font-medium text-sm">
                    +{thumbs.length - 2} more
                  </div>
                )}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Lightbox */}
      {lightboxIndex !== null && (
        <div
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center"
          onClick={() => setLightboxIndex(null)}
        >
          <button
            className="absolute top-4 right-4 text-white p-2 hover:bg-white/10 rounded-lg"
            onClick={() => setLightboxIndex(null)}
            aria-label="Close lightbox"
          >
            <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
          {lightboxIndex > 0 && (
            <button
              className="absolute left-4 text-white p-2 hover:bg-white/10 rounded-lg"
              onClick={(e) => { e.stopPropagation(); setLightboxIndex(i => i - 1) }}
            >
              ‹
            </button>
          )}
          <img
            src={photos[lightboxIndex]}
            alt={`Photo ${lightboxIndex + 1}`}
            className="max-h-screen max-w-screen-lg object-contain px-16"
            onClick={(e) => e.stopPropagation()}
          />
          {lightboxIndex < photos.length - 1 && (
            <button
              className="absolute right-4 text-white p-2 hover:bg-white/10 rounded-lg text-3xl"
              onClick={(e) => { e.stopPropagation(); setLightboxIndex(i => i + 1) }}
            >
              ›
            </button>
          )}
          <p className="absolute bottom-4 text-white text-sm">
            {lightboxIndex + 1} / {photos.length}
          </p>
        </div>
      )}
    </>
  )
}
