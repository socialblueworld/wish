import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Sparkles } from 'lucide-react';
import type { FontPairing, ThemePalette } from '../../constants/themes';
import type { RecipientRelationId, SurpriseSounds } from '../../types/surprise';
import { soundEngine } from '../../utils/soundEngine';

interface ConstellationSceneProps {
  recipientName: string;
  relation?: RecipientRelationId;
  sounds: SurpriseSounds;
  theme: ThemePalette;
  font: FontPairing;
  onComplete: () => void;
}

interface StarNode {
  id: number;
  x: number;
  y: number;
  word: string;
}

const NODE_COORDS: Array<{ id: number; x: number; y: number }> = [
  { id: 0, x: 50, y: 76 },
  { id: 1, x: 24, y: 52 },
  { id: 2, x: 26, y: 27 },
  { id: 3, x: 50, y: 37 },
  { id: 4, x: 74, y: 27 },
  { id: 5, x: 76, y: 52 },
  { id: 6, x: 50, y: 76 },
];

const RELATION_STAR_WORDS: Record<RecipientRelationId, string[]> = {
  brother: ['Day One', 'Respect', 'Loyalty', 'Laughs', 'Backup', 'Pride', 'Brothers'],
  sister: ['Family', 'Laughter', 'Kindness', 'Trust', 'Warmth', 'Sparkle', 'Always'],
  father: ['Roots', 'Guidance', 'Strength', 'Patience', 'Wisdom', 'Gratitude', 'Hero'],
  mother: ['Home', 'Warmth', 'Prayers', 'Grace', 'Care', 'Love', 'Always'],
  parents: ['Roots', 'Sacrifice', 'Warmth', 'Blessings', 'Home', 'Gratitude', 'Always'],
  friend: ['Day One', 'Laughs', 'Trust', 'Chaos', 'Loyalty', 'Memories', 'Cheers'],
  girlfriend: ['Beginning', 'Warmth', 'Laughter', 'Calm', 'Wonder', 'Adore', 'Yours'],
  boyfriend: ['First Spark', 'Trust', 'Strength', 'Calm', 'Laughter', 'Pride', 'Always'],
  sibling: ['Childhood', 'Stories', 'Chaos', 'Trust', 'Laughs', 'Family', 'Always'],
  special: ['Beginning', 'Warmth', 'Laughter', 'Calm', 'Wonder', 'Gratitude', 'Always'],
};

export function ConstellationScene({
  recipientName,
  relation = 'special',
  sounds,
  theme,
  font,
  onComplete,
}: ConstellationSceneProps) {
  const constellationNodes: StarNode[] = useMemo(() => {
    const words = RELATION_STAR_WORDS[relation] || RELATION_STAR_WORDS.special;
    return NODE_COORDS.map((coord, idx) => ({
      ...coord,
      word: words[idx] || 'Always',
    }));
  }, [relation]);
  const [connectedCount, setConnectedCount] = useState(1);
  const [autoTracing, setAutoTracing] = useState(false);
  const [completed, setCompleted] = useState(false);
  const timerRef = useRef<number | null>(null);

  // Subtle background star positions
  const bgStars = useMemo(
    () =>
      Array.from({ length: 58 }, (_, i) => ({
        id: i,
        cx: ((i * 73) % 96) + 2,
        cy: ((i * 41) % 94) + 3,
        r: (i % 3) * 0.45 + 0.65,
        delay: (i % 7) * 0.45,
        dur: 2.4 + (i % 5) * 0.6,
      })),
    []
  );

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const finishConstellation = () => {
    setCompleted(true);
    soundEngine.playSlot('teddyReveal', sounds);
    timerRef.current = window.setTimeout(() => {
      onComplete();
    }, 2400);
  };

  const handleNodeTap = (nodeIdx: number) => {
    if (completed || autoTracing) return;
    if (nodeIdx !== connectedCount) return;

    const next = connectedCount + 1;
    setConnectedCount(next);
    soundEngine.playSlot('starConnect', sounds);

    if (next >= constellationNodes.length) {
      finishConstellation();
    }
  };

  const handleAutoTrace = () => {
    if (completed || autoTracing) return;
    setAutoTracing(true);

    const step = (current: number) => {
      if (current >= constellationNodes.length) {
        setAutoTracing(false);
        finishConstellation();
        return;
      }
      setConnectedCount(current + 1);
      soundEngine.playSlot('starConnect', sounds);
      timerRef.current = window.setTimeout(() => step(current + 1), 420);
    };

    step(connectedCount);
  };

  const nextTargetIndex = connectedCount < constellationNodes.length ? connectedCount : -1;

  return (
    <section
      className="relative w-full h-screen overflow-hidden flex flex-col justify-between px-5 py-8 sm:py-11 select-none"
      aria-label="Interactive starlight constellation"
    >
      {/* Top prompt */}
      <div className="relative z-10 text-center max-w-xl mx-auto">
        <p
          className="text-sm sm:text-base font-medium tracking-wide"
          style={{ color: theme.textAccent, fontFamily: font.bodyFont }}
        >
          {completed
            ? 'Constellation aligned — opening your story…'
            : recipientName
              ? `Connect the stars for ${recipientName} (${connectedCount}/${constellationNodes.length})`
              : `Tap the glowing star in sequence (${connectedCount}/${constellationNodes.length})`}
        </p>
      </div>

      {/* Central Cosmic Star Canvas */}
      <div className="relative z-10 flex-1 flex items-center justify-center my-4">
        <div className="relative w-full max-w-[440px] aspect-square">
          <svg
            viewBox="0 0 100 100"
            className="w-full h-full overflow-visible"
            role="img"
            aria-label="Interactive heart star constellation"
          >
            {/* Ambient twinkling stars */}
            {bgStars.map((st) => (
              <motion.circle
                key={st.id}
                cx={st.cx}
                cy={st.cy}
                r={st.r * 0.36}
                fill={theme.textPrimary}
                initial={{ opacity: 0.2 }}
                animate={{ opacity: [0.15, 0.85, 0.15] }}
                transition={{
                  repeat: Infinity,
                  duration: st.dur,
                  delay: st.delay,
                  ease: 'easeInOut',
                }}
              />
            ))}

            {/* Faint guide dashed path */}
            <path
              d="M 50 76 L 24 52 L 26 27 L 50 37 L 74 27 L 76 52 L 50 76"
              fill="none"
              stroke={theme.cardBorder}
              strokeWidth="0.45"
              strokeDasharray="1.6 1.8"
              opacity={0.55}
            />

            {/* Connected glowing constellation beams */}
            {constellationNodes.slice(0, connectedCount).map((node, idx) => {
              if (idx === 0) return null;
              const prev = constellationNodes[idx - 1];
              return (
                <motion.line
                  key={`line-${idx}`}
                  x1={prev.x}
                  y1={prev.y}
                  x2={node.x}
                  y2={node.y}
                  stroke={theme.textAccent}
                  strokeWidth="0.95"
                  strokeLinecap="round"
                  initial={{ pathLength: 0, opacity: 0.4 }}
                  animate={{ pathLength: 1, opacity: 1 }}
                  transition={{ duration: 0.42, ease: 'easeOut' }}
                />
              );
            })}

            {/* Supernova celebration pulse on completion */}
            {completed && (
              <motion.circle
                cx={50}
                cy={49}
                r={8}
                fill="none"
                stroke={theme.textAccent}
                strokeWidth="0.7"
                initial={{ r: 8, opacity: 0.9 }}
                animate={{ r: 44, opacity: 0 }}
                transition={{ duration: 1.5, ease: 'easeOut', repeat: Infinity }}
              />
            )}

            {/* Star nodes */}
            {constellationNodes.slice(0, 6).map((node, idx) => {
              const isLit = idx < connectedCount || (idx === 0 && completed);
              const isNext = idx === nextTargetIndex;
              return (
                <g
                  key={node.id}
                  onClick={() => handleNodeTap(idx)}
                  className={isNext ? 'cursor-pointer' : 'cursor-default'}
                >
                  {isNext && (
                    <motion.circle
                      cx={node.x}
                      cy={node.y}
                      r={4.2}
                      fill={theme.textAccent}
                      opacity={0.28}
                      animate={{ scale: [0.9, 1.45, 0.9], opacity: [0.22, 0.48, 0.22] }}
                      transition={{ repeat: Infinity, duration: 1.5, ease: 'easeInOut' }}
                    />
                  )}
                  <circle
                    cx={node.x}
                    cy={node.y}
                    r={6.2}
                    fill="transparent"
                  />
                  <circle
                    cx={node.x}
                    cy={node.y}
                    r={isLit ? 2.1 : isNext ? 1.9 : 1.3}
                    fill={isLit || isNext ? theme.textAccent : theme.textSecondary}
                  />
                  <text
                    x={node.x}
                    y={node.y + (idx === 0 ? 7.2 : -4.4)}
                    textAnchor="middle"
                    fontSize="3.1"
                    fill={isLit ? theme.textPrimary : theme.textSecondary}
                    opacity={isLit || isNext ? 0.92 : 0.45}
                    style={{ fontFamily: font.bodyFont }}
                  >
                    {node.word}
                  </text>
                </g>
              );
            })}

            {/* Final closing tap back on bottom star */}
            {nextTargetIndex === 6 && (
              <g onClick={() => handleNodeTap(6)} className="cursor-pointer">
                <motion.circle
                  cx={50}
                  cy={76}
                  r={5.2}
                  fill={theme.textAccent}
                  opacity={0.35}
                  animate={{ scale: [0.9, 1.5, 0.9] }}
                  transition={{ repeat: Infinity, duration: 1.3 }}
                />
                <circle cx={50} cy={76} r={7} fill="transparent" />
              </g>
            )}
          </svg>
        </div>
      </div>

      {/* Bottom Action Bar */}
      <div className="relative z-10 flex flex-wrap items-center justify-center gap-3 pb-2">
        {!completed ? (
          <button
            type="button"
            onClick={handleAutoTrace}
            disabled={autoTracing}
            className="px-7 py-3.5 rounded-2xl font-medium text-sm sm:text-base inline-flex items-center gap-2 transition-transform active:scale-95 disabled:opacity-60 cursor-pointer"
            style={{
              background: theme.buttonBg,
              color: theme.buttonText,
              boxShadow: theme.buttonGlow,
            }}
          >
            <Sparkles className="w-4 h-4" aria-hidden="true" />
            <span>{autoTracing ? 'Connecting Stars…' : 'Trace All Stars ✨'}</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onComplete}
            className="px-7 py-3.5 rounded-2xl font-medium text-sm sm:text-base transition-transform active:scale-95 cursor-pointer"
            style={{
              background: theme.cardBg,
              border: `1px solid ${theme.cardBorder}`,
              color: theme.textPrimary,
            }}
          >
            Turn to Our Story
          </button>
        )}
      </div>
    </section>
  );
}
