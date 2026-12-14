import { motion } from 'motion/react';
import { Heart } from 'lucide-react';
import type { FontPairing, SurfaceTokens, TextSizeScale } from '../../constants/themes';
import type { SurpriseMilestone } from '../../types/surprise';
import { ParallaxCard } from './ParallaxCard';

interface MilestoneTimelineProps {
  milestones: SurpriseMilestone[];
  surface: SurfaceTokens;
  font: FontPairing;
  textSize: TextSizeScale;
}

export function MilestoneTimeline({
  milestones,
  surface,
  font,
  textSize,
}: MilestoneTimelineProps) {
  const validMilestones = milestones.filter(
    (m) => m.title.trim().length > 0 || m.note.trim().length > 0
  );
  if (validMilestones.length === 0) return null;

  const isEditorial = surface.designId === 'editorial-magazine';
  const isScrapbook = surface.designId === 'scrapbook-polaroid';

  return (
    <motion.section
      initial={{ opacity: 0, y: 26 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
      className="w-full max-w-4xl mx-auto px-4 sm:px-6 py-12"
      aria-label="Milestone timeline"
    >
      <div className="text-center mb-10">
        <h2
          className="font-semibold tracking-tight text-balance mb-2"
          style={{
            fontFamily: font.displayFont,
            fontSize: textSize.sectionHeading,
            color: surface.textPrimary,
          }}
        >
          Our Journey So Far
        </h2>
        <p
          className="opacity-85"
          style={{
            fontFamily: font.bodyFont,
            fontSize: textSize.bodyText,
            color: surface.textSecondary,
          }}
        >
          Chapters that made this story unforgettable.
        </p>
      </div>

      <div className="relative">
        {/* Vertical Spine */}
        <div
          aria-hidden="true"
          className="absolute left-5 md:left-1/2 top-2 bottom-2 w-px -translate-x-1/2"
          style={{
            background: `linear-gradient(to bottom, transparent, ${surface.textAccent}, transparent)`,
            opacity: surface.isLightPaper ? 0.35 : 0.45,
          }}
        />

        <div className="space-y-8">
          {validMilestones.map((item, idx) => {
            const isLeft = idx % 2 === 0;
            return (
              <motion.div
                key={item.id || idx}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{
                  duration: 0.65,
                  delay: Math.min(idx * 0.08, 0.25),
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="relative grid grid-cols-1 md:grid-cols-2 gap-4 items-center pl-12 md:pl-0"
              >
                {/* Center Spine Marker */}
                <div
                  aria-hidden="true"
                  className="absolute left-5 md:left-1/2 top-6 md:top-1/2 -translate-x-1/2 md:-translate-y-1/2 w-8 h-8 rounded-full border flex items-center justify-center z-10 text-xs font-semibold tabular-nums"
                  style={{
                    backgroundColor: surface.cardBg,
                    borderColor: surface.textAccent,
                    color: surface.textAccent,
                    boxShadow: surface.isLightPaper ? 'none' : surface.cardShadow,
                  }}
                >
                  {isEditorial ? (
                    <span>{String(idx + 1).padStart(2, '0')}</span>
                  ) : (
                    <Heart
                      className="w-3.5 h-3.5"
                      style={{ color: surface.textAccent, fill: surface.textAccent }}
                    />
                  )}
                </div>

                {/* Desktop Alternating Slot */}
                <div
                  className={
                    isLeft
                      ? 'md:col-start-1 md:pr-10 md:text-right'
                      : 'md:col-start-2 md:pl-10 md:text-left'
                  }
                >
                  <ParallaxCard
                    tiltMax={2.5}
                    shiftMax={4}
                    glareOpacity={surface.isLightPaper ? 0.02 : 0.06}
                    className={`relative ${surface.radiusClass} p-5 sm:p-6 border overflow-hidden`}
                    style={{
                      backgroundColor: surface.cardBg,
                      borderColor: surface.cardBorder,
                      boxShadow: surface.cardShadow,
                      borderStyle: isScrapbook ? 'dashed' : 'solid',
                    }}
                  >
                    {item.dateLabel && (
                      <p
                        className="text-xs font-medium tracking-wide mb-1.5 tabular-nums"
                        style={{ color: surface.textAccent, fontFamily: font.bodyFont }}
                      >
                        {item.dateLabel}
                      </p>
                    )}
                    <h3
                      className="text-lg sm:text-xl font-semibold mb-2 text-balance"
                      style={{ fontFamily: font.displayFont, color: surface.textPrimary }}
                    >
                      {item.title}
                    </h3>
                    {item.note && (
                      <p
                        className="text-sm leading-relaxed opacity-90"
                        style={{ fontFamily: font.bodyFont, color: surface.textSecondary }}
                      >
                        {item.note}
                      </p>
                    )}
                  </ParallaxCard>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </motion.section>
  );
}
