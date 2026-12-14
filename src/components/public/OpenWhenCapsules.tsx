import { useState } from 'react';
import { motion } from 'motion/react';
import { LockOpen, Mail, RotateCcw } from 'lucide-react';
import type { FontPairing, SurfaceTokens, TextSizeScale } from '../../constants/themes';
import type { SurpriseCapsule, SurpriseSounds } from '../../types/surprise';
import { soundEngine } from '../../utils/soundEngine';
import { ParallaxCard } from './ParallaxCard';

interface OpenWhenCapsulesProps {
  capsules: SurpriseCapsule[];
  sounds?: SurpriseSounds;
  surface: SurfaceTokens;
  font: FontPairing;
  textSize: TextSizeScale;
}

export function OpenWhenCapsules({
  capsules,
  sounds,
  surface,
  font,
  textSize,
}: OpenWhenCapsulesProps) {
  const [openedIds, setOpenedIds] = useState<string[]>([]);

  const valid = capsules.filter(
    (c) => c.prompt.trim().length > 0 || c.secretNote.trim().length > 0
  );
  if (valid.length === 0) return null;

  const toggleCapsule = (id: string) => {
    setOpenedIds((prev) => {
      const exists = prev.includes(id);
      if (!exists) {
        soundEngine.playSlot('envelopeOpen', sounds);
      }
      return exists ? prev.filter((item) => item !== id) : [...prev, id];
    });
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
      className="w-full max-w-4xl mx-auto px-4 sm:px-6 py-10"
      aria-label="Open when keepsake capsules"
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
          Open-When Keepsakes & Vouchers
        </h2>
        <p
          className="opacity-85"
          style={{
            fontFamily: font.bodyFont,
            fontSize: textSize.bodyText,
            color: surface.textSecondary,
          }}
        >
          Tap any sealed envelope below whenever the moment fits.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
        {valid.map((cap, idx) => {
          const isOpen = openedIds.includes(cap.id);
          return (
            <motion.div
              key={cap.id}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.55, delay: Math.min(idx * 0.08, 0.24) }}
            >
              <ParallaxCard
                tiltMax={2.8}
                shiftMax={4}
                glareOpacity={surface.isLightPaper ? 0.03 : 0.07}
                className={`relative h-full ${surface.radiusClass} p-5 sm:p-6 border flex flex-col justify-between gap-4 overflow-hidden transition-colors`}
                style={{
                  backgroundColor: surface.cardBg,
                  borderColor: isOpen ? surface.textAccent : surface.cardBorder,
                  boxShadow: surface.cardShadow,
                  borderStyle:
                    surface.designId === 'scrapbook-polaroid' ? 'dashed' : 'solid',
                }}
              >
                {/* Scrapbook tape accent */}
                {surface.designId === 'scrapbook-polaroid' && (
                  <span
                    aria-hidden="true"
                    className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-14 h-4 rotate-[-2deg] opacity-75"
                    style={{ backgroundColor: 'rgba(217, 179, 130, 0.55)' }}
                  />
                )}

                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="text-xs font-medium tracking-wide"
                      style={{ color: surface.textAccent, fontFamily: font.bodyFont }}
                    >
                      {cap.badge || 'Keepsake'}
                    </span>
                    {isOpen ? (
                      <LockOpen
                        className="w-4 h-4 shrink-0"
                        style={{ color: surface.textAccent }}
                        aria-hidden="true"
                      />
                    ) : (
                      <Mail
                        className="w-4 h-4 shrink-0 opacity-75"
                        style={{ color: surface.textAccent }}
                        aria-hidden="true"
                      />
                    )}
                  </div>

                  <h3
                    className="text-base sm:text-lg font-semibold leading-snug text-balance"
                    style={{ fontFamily: font.displayFont, color: surface.textPrimary }}
                  >
                    {cap.prompt}
                  </h3>

                  {isOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.35 }}
                      className="pt-3 border-t text-sm leading-relaxed whitespace-pre-line"
                      style={{
                        borderColor: surface.dividerColor,
                        color: surface.textSecondary,
                        fontFamily: font.bodyFont,
                      }}
                    >
                      {cap.secretNote}
                    </motion.div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => toggleCapsule(cap.id)}
                  className="w-full py-2.5 px-4 rounded-xl text-xs font-medium border inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  style={{
                    borderColor: surface.cardBorder,
                    backgroundColor: surface.subtleSurface,
                    color: surface.textPrimary,
                  }}
                >
                  {isOpen ? (
                    <>
                      <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Seal Envelope</span>
                    </>
                  ) : (
                    <span>Unseal & Read</span>
                  )}
                </button>
              </ParallaxCard>
            </motion.div>
          );
        })}
      </div>
    </motion.section>
  );
}
