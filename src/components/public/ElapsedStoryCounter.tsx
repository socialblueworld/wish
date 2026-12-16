import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { FontPairing, SurfaceTokens, TextSizeScale } from '../../constants/themes';
import type { TimerModeId } from '../../types/surprise';
import { calculateTimerIST, formatISTDisplay } from '../../utils/timeCalc';
import { ParallaxCard } from './ParallaxCard';

interface ElapsedStoryCounterProps {
  startDate: string;
  startTime: string;
  timerMode?: TimerModeId;
  heading: string;
  subtitle: string;
  surface: SurfaceTokens;
  font: FontPairing;
  textSize: TextSizeScale;
  compact?: boolean;
}

export function ElapsedStoryCounter({
  startDate,
  startTime,
  timerMode = 'elapsed',
  heading,
  subtitle,
  surface,
  font,
  textSize,
  compact = false,
}: ElapsedStoryCounterProps) {
  const [elapsed, setElapsed] = useState(() =>
    calculateTimerIST(startDate, startTime, timerMode)
  );

  useEffect(() => {
    setElapsed(calculateTimerIST(startDate, startTime, timerMode));
    const timer = window.setInterval(() => {
      setElapsed(calculateTimerIST(startDate, startTime, timerMode));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [startDate, startTime, timerMode]);

  const units = [
    { label: 'Days', value: elapsed.days },
    { label: 'Hours', value: elapsed.hours },
    { label: 'Minutes', value: elapsed.minutes },
    { label: 'Seconds', value: elapsed.seconds },
  ];

  const isReverse = timerMode === 'countdown';

  return (
    <motion.section
      initial={{ opacity: 0, y: 28 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
      className={
        compact
          ? 'w-full h-full flex flex-col justify-between text-center'
          : 'w-full max-w-4xl mx-auto px-4 sm:px-6 pt-12 pb-10 text-center'
      }
      aria-label={isReverse ? 'Birthday & event countdown timer' : 'Elapsed time counter'}
    >
      <div>
        <p
          className="text-xs sm:text-sm tracking-wide mb-2.5 opacity-85"
          style={{ color: surface.textAccent, fontFamily: font.bodyFont }}
        >
          {isReverse
            ? elapsed.isReached
              ? `Celebration Moment · ${formatISTDisplay(startDate, startTime)}`
              : `Countdown to ${formatISTDisplay(startDate, startTime)}`
            : formatISTDisplay(startDate, startTime)}
        </p>

        <h2
          className="font-semibold tracking-tight text-balance mb-2.5"
          style={{
            fontFamily: font.displayFont,
            fontSize: textSize.sectionHeading,
            color: surface.textPrimary,
          }}
        >
          {heading}
        </h2>

        <p
          className="max-w-xl mx-auto mb-8 opacity-90"
          style={{
            fontFamily: font.bodyFont,
            fontSize: textSize.bodyText,
            color: surface.textSecondary,
          }}
        >
          {isReverse
            ? elapsed.isReached
              ? 'The wait is over — Happy Birthday & Celebration Time! 🎉'
              : subtitle || 'Counting down every second until your special day.'
            : elapsed.isFuture
              ? 'Counting gently toward our moment.'
              : subtitle}
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 sm:gap-5">
        {units.map((unit, idx) => {
          const formatted =
            unit.label === 'Days'
              ? String(unit.value)
              : String(unit.value).padStart(2, '0');

          return (
            <ParallaxCard
              key={unit.label}
              tiltMax={4.2}
              shiftMax={4}
              glareOpacity={surface.isLightPaper ? 0.03 : 0.09}
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.65,
                delay: 0.12 + idx * 0.08,
                ease: [0.16, 1, 0.3, 1],
              }}
              className={`relative ${surface.radiusClass} px-4 py-6 sm:py-7 border overflow-hidden`}
              style={{
                backgroundColor: surface.cardBg,
                borderColor: surface.cardBorder,
                boxShadow: surface.cardShadow,
                borderStyle:
                  surface.designId === 'scrapbook-polaroid' ? 'dashed' : 'solid',
              }}
            >
              <div
                className="relative h-12 sm:h-16 flex items-center justify-center overflow-hidden"
                style={{
                  fontFamily: font.displayFont,
                  fontSize: textSize.timerDigit,
                  color: surface.textPrimary,
                }}
              >
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.span
                    key={formatted}
                    initial={{ y: 14, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: -14, opacity: 0 }}
                    transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                    className="tabular-nums font-semibold leading-none"
                  >
                    {formatted}
                  </motion.span>
                </AnimatePresence>
              </div>
              <span
                className="block mt-2 text-xs sm:text-sm font-medium tracking-wide"
                style={{
                  fontFamily: font.bodyFont,
                  color: surface.textAccent,
                }}
              >
                {unit.label}
              </span>
            </ParallaxCard>
          );
        })}
      </div>
    </motion.section>
  );
}
