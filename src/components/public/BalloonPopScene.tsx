import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Sparkles } from 'lucide-react';
import type { FontPairing, ThemePalette } from '../../constants/themes';
import type { RecipientRelationId, SurpriseSounds } from '../../types/surprise';
import { soundEngine } from '../../utils/soundEngine';

interface BalloonPopSceneProps {
  recipientName: string;
  relation: RecipientRelationId;
  sounds?: SurpriseSounds;
  theme: ThemePalette;
  font: FontPairing;
  onComplete: () => void;
}

interface BalloonSpec {
  id: number;
  word: string;
  color: string;
  highlight: string;
  delay: number;
  floatY: number;
}

export function BalloonPopScene({
  recipientName,
  relation,
  sounds,
  theme,
  font,
  onComplete,
}: BalloonPopSceneProps) {
  const [poppedIds, setPoppedIds] = useState<number[]>([]);

  const balloons: BalloonSpec[] = useMemo(() => {
    const wordSets: Record<RecipientRelationId, string[]> = {
      brother: ['Brother', 'Backup', 'Legend', 'Respect', 'Always', 'Cheers!'],
      sister: ['Best Sis', 'Sparkle', 'Chaos', 'Smile', 'Family', 'Bright'],
      father: ['Papa', 'Strength', 'Guide', 'Respect', 'Grateful', 'Hero'],
      mother: ['Maa', 'Warmth', 'Grace', 'Prayers', 'Home', 'Love'],
      parents: ['Thankful', 'Blessings', 'Warmth', 'Home', 'Peace', 'Grateful'],
      friend: ['Cheers!', 'Bestie', 'Laughs', 'Always', 'Memories', 'Joy'],
      girlfriend: ['Adore', 'Always', 'Smile', 'Sweet', 'Forever', 'Yours'],
      boyfriend: ['Cheers', 'Always', 'Steady', 'Smile', 'Proud', 'Heart'],
      sibling: ['Legend', 'Chaos', 'Family', 'Cheers', 'Proud', 'Always'],
      special: ['Smile', 'Wish', 'Bright', 'Always', 'Moments', 'Joy'],
    };
    const words = wordSets[relation] || wordSets.special;
    const colors = [
      theme.heartHex,
      theme.ribbonHex,
      theme.particleColors[0],
      theme.textAccent,
      theme.particleColors[1],
      theme.waxSealHex,
    ];
    return words.map((word, idx) => ({
      id: idx,
      word,
      color: colors[idx % colors.length],
      highlight: 'rgba(255,255,255,0.42)',
      delay: idx * 0.18,
      floatY: idx % 2 === 0 ? -12 : 10,
    }));
  }, [relation, theme]);

  const handlePop = (id: number) => {
    if (poppedIds.includes(id)) return;
    const next = [...poppedIds, id];
    setPoppedIds(next);
    soundEngine.playSlot('balloonPop', sounds);

    if (next.length >= balloons.length) {
      window.setTimeout(() => {
        soundEngine.playSlot('teddyReveal', sounds);
        onComplete();
      }, 950);
    }
  };

  const remaining = balloons.length - poppedIds.length;

  return (
    <section
      className="relative w-full min-h-screen flex flex-col items-center justify-between px-4 sm:px-6 py-10 sm:py-12 overflow-hidden"
      aria-label="Interactive balloon pop surprise"
    >
      {/* Top Prompt */}
      <div className="relative z-10 text-center max-w-xl mx-auto pt-4">
        <p
          className="text-xs sm:text-sm tracking-wide opacity-85 mb-2"
          style={{ color: theme.textAccent, fontFamily: font.bodyFont }}
        >
          {remaining > 0
            ? `${remaining} celebration ${remaining === 1 ? 'balloon' : 'balloons'} left to pop`
            : 'All wishes popped! Turning to your story…'}
        </p>
        <h2
          className="text-2xl sm:text-4xl font-semibold tracking-tight text-balance"
          style={{ fontFamily: font.displayFont, color: theme.textPrimary }}
        >
          {recipientName
            ? `Pop the balloons for ${recipientName}!`
            : 'Tap each balloon to pop a wish'}
        </h2>
      </div>

      {/* Interactive Balloons Field */}
      <div className="relative z-10 w-full max-w-4xl mx-auto grid grid-cols-2 sm:grid-cols-3 gap-6 sm:gap-8 my-auto py-8">
        {balloons.map((b) => {
          const popped = poppedIds.includes(b.id);
          return (
            <div
              key={b.id}
              className="relative h-44 sm:h-52 flex items-center justify-center"
            >
              <AnimatePresence mode="wait">
                {!popped ? (
                  <motion.button
                    key="balloon"
                    type="button"
                    onClick={() => handlePop(b.id)}
                    initial={{ scale: 0.7, opacity: 0, y: 24 }}
                    animate={{
                      scale: 1,
                      opacity: 1,
                      y: [0, b.floatY, 0],
                    }}
                    exit={{ scale: 1.45, opacity: 0 }}
                    transition={{
                      y: {
                        repeat: Infinity,
                        duration: 2.8 + b.delay,
                        ease: 'easeInOut',
                      },
                      scale: { duration: 0.25 },
                    }}
                    whileHover={{ scale: 1.07 }}
                    whileTap={{ scale: 0.92 }}
                    className="group relative flex flex-col items-center focus-visible:outline-2 focus-visible:outline-white cursor-pointer"
                    aria-label={`Pop balloon ${b.word}`}
                  >
                    <svg
                      width="104"
                      height="138"
                      viewBox="0 0 104 138"
                      fill="none"
                      className="drop-shadow-xl"
                      aria-hidden="true"
                    >
                      {/* String */}
                      <path
                        d="M52 104 Q46 118 54 128 Q58 134 50 138"
                        stroke="rgba(255,255,255,0.55)"
                        strokeWidth="1.75"
                        fill="none"
                      />
                      {/* Knot */}
                      <polygon points="48,104 56,104 52,98" fill={b.color} />
                      {/* Balloon Body */}
                      <ellipse cx="52" cy="52" rx="42" ry="48" fill={b.color} />
                      {/* Specular Highlight */}
                      <ellipse
                        cx="35"
                        cy="33"
                        rx="10"
                        ry="16"
                        transform="rotate(-24 35 33)"
                        fill={b.highlight}
                      />
                    </svg>
                    <span
                      className="absolute top-10 px-2 text-xs sm:text-sm font-semibold tracking-wide pointer-events-none drop-shadow"
                      style={{ color: '#ffffff', fontFamily: font.displayFont }}
                    >
                      Tap
                    </span>
                  </motion.button>
                ) : (
                  <motion.div
                    key="popped-wish"
                    initial={{ scale: 0.5, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: 'spring', stiffness: 280, damping: 18 }}
                    className="relative flex flex-col items-center justify-center text-center px-4 py-3 rounded-2xl border"
                    style={{
                      backgroundColor: theme.cardBg,
                      borderColor: theme.cardBorder,
                      boxShadow: theme.cardGlow,
                    }}
                  >
                    <Sparkles
                      className="w-4 h-4 mb-1"
                      style={{ color: theme.textAccent }}
                      aria-hidden="true"
                    />
                    <span
                      className="text-base sm:text-lg font-semibold"
                      style={{ fontFamily: font.displayFont, color: theme.textPrimary }}
                    >
                      {b.word}
                    </span>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>

      {/* Bottom Dock */}
      <div className="relative z-10 pb-2">
        <button
          type="button"
          onClick={() => {
            soundEngine.playSlot('teddyReveal', sounds);
            onComplete();
          }}
          className="px-6 py-3 rounded-2xl text-sm font-medium border transition-transform active:scale-95 cursor-pointer"
          style={{
            backgroundColor: poppedIds.length >= 3 ? theme.bgHex : theme.cardBg,
            backgroundImage: poppedIds.length >= 3 ? theme.buttonBg : undefined,
            borderColor: theme.cardBorder,
            color: theme.textPrimary,
            boxShadow: poppedIds.length >= 3 ? theme.buttonGlow : undefined,
          }}
        >
          {poppedIds.length >= balloons.length
            ? 'Opening Story…'
            : poppedIds.length > 0
              ? 'Continue to Story'
              : 'Skip Balloons → Open Story'}
        </button>
      </div>
    </section>
  );
}
