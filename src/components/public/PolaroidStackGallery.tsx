import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion, type PanInfo } from 'motion/react';
import { ChevronLeft, ChevronRight, Heart, Maximize2, RotateCw, X } from 'lucide-react';
import type { FontPairing, SurfaceTokens, TextSizeScale, ThemePalette } from '../../constants/themes';
import type { SurprisePhoto, SurpriseSounds } from '../../types/surprise';
import { soundEngine } from '../../utils/soundEngine';

interface PolaroidStackGalleryProps {
  photos: SurprisePhoto[];
  sounds?: SurpriseSounds;
  theme: ThemePalette;
  surface: SurfaceTokens;
  font: FontPairing;
  textSize: TextSizeScale;
}

const DECK_TILTS = [0, -3.5, 3.2, -5.5];

export function PolaroidStackGallery({
  photos,
  sounds,
  theme,
  surface,
  font,
  textSize,
}: PolaroidStackGalleryProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [exitDirection, setExitDirection] = useState<1 | -1>(1);

  const safePhotos = photos.length > 0 ? photos : [];

  const stepCard = useCallback(
    (dir: 1 | -1) => {
      if (safePhotos.length <= 1) return;
      setExitDirection(dir);
      setActiveIndex((prev) => (prev + dir + safePhotos.length) % safePhotos.length);
      soundEngine.playSlot('photoMemory', sounds);
    },
    [safePhotos.length, sounds]
  );

  useEffect(() => {
    if (lightboxIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIndex(null);
      if (e.key === 'ArrowRight') {
        setLightboxIndex((prev) => (prev === null ? null : (prev + 1) % safePhotos.length));
      }
      if (e.key === 'ArrowLeft') {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev - 1 + safePhotos.length) % safePhotos.length
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxIndex, safePhotos.length]);

  if (safePhotos.length === 0) return null;

  const visibleDepth = Math.min(4, safePhotos.length);
  const visibleStack = Array.from({ length: visibleDepth }, (_, offset) => {
    const idx = (activeIndex + offset) % safePhotos.length;
    return { photo: safePhotos[idx], index: idx, offset };
  }).reverse(); // render bottom-to-top so offset 0 sits on top

  const handleDragEnd = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (safePhotos.length <= 1) return;
    if (info.offset.x > 70 || info.velocity.x > 350) {
      stepCard(-1);
    } else if (info.offset.x < -70 || info.velocity.x < -350) {
      stepCard(1);
    }
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 26 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
      className="w-full max-w-4xl mx-auto px-4 sm:px-6 py-12"
      aria-label="Polaroid photo memories"
    >
      <div className="text-center mb-8">
        <h2
          className="font-semibold tracking-tight text-balance mb-2"
          style={{
            fontFamily: font.displayFont,
            fontSize: textSize.sectionHeading,
            color: surface.textPrimary,
          }}
        >
          Polaroid Memories
        </h2>
        <p
          className="opacity-85"
          style={{
            fontFamily: font.bodyFont,
            fontSize: textSize.bodyText,
            color: surface.textSecondary,
          }}
        >
          {safePhotos.length > 1
            ? 'Drag or tap the stack to flip through your keepsakes.'
            : 'A snapshot kept close.'}
        </p>
      </div>

      {/* Polaroid Deck Stage */}
      <div className="relative max-w-sm sm:max-w-md mx-auto h-[410px] sm:h-[450px] flex items-center justify-center select-none">
        <AnimatePresence initial={false} mode="popLayout">
          {visibleStack.map(({ photo, index, offset }) => {
            const isTop = offset === 0;
            const tilt = DECK_TILTS[offset] ?? 0;
            const yOffset = offset * 8;
            const scale = 1 - offset * 0.045;

            return (
              <motion.div
                key={`${photo.id}-${index}`}
                style={{
                  zIndex: visibleDepth - offset,
                  transformOrigin: 'center bottom',
                }}
                initial={{
                  scale: 0.92,
                  opacity: 0,
                  x: exitDirection * 90,
                  rotate: exitDirection * 8,
                }}
                animate={{
                  scale,
                  opacity: 1,
                  x: 0,
                  y: yOffset,
                  rotate: tilt,
                }}
                exit={{
                  x: -exitDirection * 240,
                  opacity: 0,
                  rotate: -exitDirection * 14,
                  scale: 0.9,
                }}
                transition={{
                  type: 'spring',
                  stiffness: 240,
                  damping: 24,
                }}
                drag={isTop && safePhotos.length > 1 ? 'x' : false}
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.45}
                onDragEnd={isTop ? handleDragEnd : undefined}
                whileDrag={{ scale: 1.03, cursor: 'grabbing' }}
                className={`absolute inset-x-2 sm:inset-x-4 rounded-2xl bg-[#fbf8f3] p-3.5 pb-6 shadow-2xl border border-black/10 ${
                  isTop && safePhotos.length > 1 ? 'cursor-grab' : ''
                }`}
              >
                {/* Polaroid Photo Window */}
                <div className="relative aspect-[4/3] w-full rounded-lg overflow-hidden bg-slate-900">
                  {failedImages[photo.id] ? (
                    <div
                      className="w-full h-full flex flex-col items-center justify-center p-6 text-center"
                      style={{ background: theme.bgGradient }}
                    >
                      <Heart
                        className="w-8 h-8 mb-2"
                        style={{ color: theme.textAccent }}
                        aria-hidden="true"
                      />
                      <span className="text-xs text-white/80">Memory Keepsake</span>
                    </div>
                  ) : (
                    <img
                      src={photo.url}
                      alt={photo.caption || `Memory ${index + 1}`}
                      loading="lazy"
                      draggable={false}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedImages((prev) => ({ ...prev, [photo.id]: true }))
                      }
                      className="w-full h-full object-cover"
                    />
                  )}

                  {isTop && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setLightboxIndex(index);
                        soundEngine.playSlot('photoMemory', sounds);
                      }}
                      className="absolute top-2.5 right-2.5 p-2 rounded-lg bg-black/55 hover:bg-black/75 text-white transition-colors cursor-pointer"
                      aria-label="View full screen photo"
                    >
                      <Maximize2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  )}
                </div>

                {/* Handwritten-feel Polaroid Caption Margin */}
                <div className="pt-4 px-1 flex items-center justify-between gap-2 min-h-[54px]">
                  <p
                    className="text-sm sm:text-base text-slate-800 leading-snug line-clamp-2 text-left"
                    style={{ fontFamily: font.displayFont }}
                  >
                    {photo.caption || `Memory ${index + 1}`}
                  </p>
                  <span className="text-xs font-mono tabular-nums text-slate-500 shrink-0">
                    {index + 1}/{safePhotos.length}
                  </span>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {/* Deck Navigation Controls */}
      {safePhotos.length > 1 && (
        <div className="mt-4 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => stepCard(-1)}
            className="p-3 rounded-full border transition-transform active:scale-95 cursor-pointer"
            style={{
              backgroundColor: surface.cardBg,
              borderColor: surface.cardBorder,
              color: surface.textPrimary,
            }}
            aria-label="Previous polaroid"
          >
            <ChevronLeft className="w-5 h-5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => stepCard(1)}
            className="px-4 py-2.5 rounded-full border text-xs font-medium inline-flex items-center gap-1.5 transition-transform active:scale-95 cursor-pointer"
            style={{
              backgroundColor: surface.cardBg,
              borderColor: surface.cardBorder,
              color: surface.textPrimary,
            }}
          >
            <RotateCw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Next Memory</span>
          </button>

          <button
            type="button"
            onClick={() => stepCard(1)}
            className="p-3 rounded-full border transition-transform active:scale-95 cursor-pointer"
            style={{
              backgroundColor: surface.cardBg,
              borderColor: surface.cardBorder,
              color: surface.textPrimary,
            }}
            aria-label="Next polaroid"
          >
            <ChevronRight className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Fullscreen Lightbox Modal */}
      <AnimatePresence>
        {lightboxIndex !== null && safePhotos[lightboxIndex] && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/92 flex flex-col items-center justify-center p-4 sm:p-8"
            onClick={() => setLightboxIndex(null)}
            role="dialog"
            aria-modal="true"
            aria-label="Full screen memory viewer"
          >
            <button
              type="button"
              onClick={() => setLightboxIndex(null)}
              className="absolute top-4 right-4 p-3 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
              aria-label="Close full screen viewer"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>

            <div
              className="relative max-w-5xl w-full max-h-[80vh] flex items-center justify-center"
              onClick={(e) => e.stopPropagation()}
            >
              <img
                src={safePhotos[lightboxIndex].url}
                alt={safePhotos[lightboxIndex].caption || 'Memory photo'}
                referrerPolicy="no-referrer"
                className="max-h-[75vh] max-w-full rounded-2xl object-contain shadow-2xl"
              />

              {safePhotos.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxIndex(
                        (lightboxIndex - 1 + safePhotos.length) % safePhotos.length
                      )
                    }
                    className="absolute left-2 sm:left-4 p-3 rounded-full bg-black/60 hover:bg-black/80 text-white border border-white/15"
                    aria-label="Previous photo"
                  >
                    <ChevronLeft className="w-5 h-5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxIndex((lightboxIndex + 1) % safePhotos.length)
                    }
                    className="absolute right-2 sm:right-4 p-3 rounded-full bg-black/60 hover:bg-black/80 text-white border border-white/15"
                    aria-label="Next photo"
                  >
                    <ChevronRight className="w-5 h-5" aria-hidden="true" />
                  </button>
                </>
              )}
            </div>

            {safePhotos[lightboxIndex].caption && (
              <p
                className="mt-4 text-center text-sm sm:text-base text-white/90 max-w-2xl"
                style={{ fontFamily: font.bodyFont }}
              >
                {safePhotos[lightboxIndex].caption}
              </p>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.section>
  );
}
