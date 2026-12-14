import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Mic, Pause, Play } from 'lucide-react';
import type { FontPairing, SurfaceTokens, TextSizeScale, ThemePalette } from '../../constants/themes';
import { sanitizeMediaUrl } from '../../utils/lockCrypto';
import { soundEngine } from '../../utils/soundEngine';
import { ParallaxCard } from './ParallaxCard';

interface VoiceCassettePlayerProps {
  voiceUrl?: string;
  label?: string;
  recipientName: string;
  theme: ThemePalette;
  surface: SurfaceTokens;
  font: FontPairing;
  textSize: TextSizeScale;
  compact?: boolean;
}

const BAR_HEIGHTS = [0.42, 0.75, 0.56, 0.92, 0.64, 0.84, 0.48, 0.96, 0.68, 0.8, 0.52, 0.88, 0.6, 0.72, 0.45, 0.78];

function formatDuration(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function VoiceCassettePlayer({
  voiceUrl,
  label,
  recipientName,
  theme,
  surface,
  font,
  textSize,
  compact = false,
}: VoiceCassettePlayerProps) {
  const safeUrl = sanitizeMediaUrl(voiceUrl);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    setPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    soundEngine.setBgDucking(false);
  }, [safeUrl]);

  useEffect(() => {
    return () => {
      soundEngine.setBgDucking(false);
    };
  }, []);

  if (!safeUrl) return null;

  const togglePlay = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (playing) {
      audio.pause();
      setPlaying(false);
      soundEngine.setBgDucking(false);
    } else {
      soundEngine.stopPreviousSfx();
      soundEngine.setBgDucking(true);
      audio
        .play()
        .then(() => {
          setPlaying(true);
        })
        .catch(() => {
          setPlaying(false);
          soundEngine.setBgDucking(false);
        });
    }
  };

  const progressRatio = duration > 0 ? Math.min(1, currentTime / duration) : 0;

  return (
    <motion.section
      initial={{ opacity: 0, y: 26 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
      className={
        compact
          ? 'w-full h-full flex flex-col justify-center'
          : 'w-full max-w-2xl mx-auto px-4 sm:px-6 py-10'
      }
      aria-label="Voice note cassette player"
    >
      <audio
        ref={audioRef}
        src={safeUrl}
        preload="metadata"
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime || 0)}
        onEnded={() => {
          setPlaying(false);
          setCurrentTime(0);
          soundEngine.setBgDucking(false);
        }}
      />

      <ParallaxCard
        tiltMax={2.8}
        shiftMax={4}
        glareOpacity={surface.isLightPaper ? 0.02 : 0.07}
        className={`relative ${surface.radiusClass} p-6 sm:p-8 border overflow-hidden`}
        style={{
          backgroundColor: surface.cardBg,
          borderColor: surface.cardBorder,
          boxShadow: surface.cardShadow,
          borderStyle: surface.designId === 'scrapbook-polaroid' ? 'dashed' : 'solid',
        }}
      >
        <div className="flex items-center justify-between gap-3 mb-5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className="w-9 h-9 rounded-xl border flex items-center justify-center shrink-0"
              style={{
                borderColor: surface.cardBorder,
                backgroundColor: surface.subtleSurface,
              }}
            >
              <Mic className="w-4 h-4" style={{ color: surface.textAccent }} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2
                className="text-lg sm:text-xl font-semibold truncate"
                style={{ fontFamily: font.displayFont, color: surface.textPrimary }}
              >
                {label?.trim() || `A Voice Note For ${recipientName || 'You'}`}
              </h2>
              <p
                className="text-xs opacity-80"
                style={{ fontFamily: font.bodyFont, color: surface.textSecondary }}
              >
                Recorded keepsake · Side A
              </p>
            </div>
          </div>

          <span
            className="text-xs font-mono tabular-nums shrink-0"
            style={{ color: surface.textAccent }}
          >
            {formatDuration(currentTime)} / {formatDuration(duration)}
          </span>
        </div>

        <div
          className="rounded-2xl border p-4 sm:p-5 mb-5"
          style={{
            borderColor: surface.cardBorder,
            background: surface.isLightPaper ? 'rgba(40, 26, 20, 0.06)' : 'rgba(0, 0, 0, 0.28)',
          }}
        >
          <div className="flex items-center justify-between gap-4">
            <motion.div
              animate={playing ? { rotate: 360 } : { rotate: 0 }}
              transition={
                playing
                  ? { repeat: Infinity, duration: 2.2, ease: 'linear' }
                  : { duration: 0.25 }
              }
              className="w-12 h-12 sm:w-14 sm:h-14 rounded-full border-2 border-dashed flex items-center justify-center shrink-0"
              style={{
                borderColor: surface.textAccent,
                backgroundColor: surface.subtleSurface,
              }}
              aria-hidden="true"
            >
              <div
                className="w-4 h-4 rounded-full border"
                style={{
                  borderColor: surface.cardBorder,
                  backgroundColor: surface.cardBg,
                }}
              />
            </motion.div>

            <div className="flex-1 flex items-center justify-center gap-1 h-12 px-2 overflow-hidden">
              {BAR_HEIGHTS.map((baseH, idx) => {
                const activeBar = idx / BAR_HEIGHTS.length <= progressRatio;
                return (
                  <motion.span
                    key={idx}
                    animate={
                      playing
                        ? {
                            scaleY: [baseH * 0.45, Math.min(1, baseH * 1.15), baseH * 0.55],
                          }
                        : { scaleY: baseH * 0.45 }
                    }
                    transition={
                      playing
                        ? {
                            repeat: Infinity,
                            duration: 0.55 + (idx % 4) * 0.14,
                            ease: 'easeInOut',
                          }
                        : { duration: 0.2 }
                    }
                    className="w-1.5 sm:w-2 h-10 rounded-full origin-center"
                    style={{
                      backgroundColor: activeBar || playing ? surface.textAccent : surface.cardBorder,
                      opacity: activeBar || playing ? 0.95 : 0.45,
                    }}
                  />
                );
              })}
            </div>

            <motion.div
              animate={playing ? { rotate: 360 } : { rotate: 0 }}
              transition={
                playing
                  ? { repeat: Infinity, duration: 2.2, ease: 'linear' }
                  : { duration: 0.25 }
              }
              className="w-12 h-12 sm:w-14 sm:h-14 rounded-full border-2 border-dashed flex items-center justify-center shrink-0"
              style={{
                borderColor: surface.textAccent,
                backgroundColor: surface.subtleSurface,
              }}
              aria-hidden="true"
            >
              <div
                className="w-4 h-4 rounded-full border"
                style={{
                  borderColor: surface.cardBorder,
                  backgroundColor: surface.cardBg,
                }}
              />
            </motion.div>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={togglePlay}
            className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-white cursor-pointer"
            style={{
              background: theme.buttonBg,
              color: theme.buttonText,
              boxShadow: theme.buttonGlow,
            }}
            aria-label={playing ? 'Pause voice note' : 'Play voice note'}
          >
            {playing ? (
              <Pause className="w-5 h-5" aria-hidden="true" />
            ) : (
              <Play className="w-5 h-5 ml-0.5" aria-hidden="true" />
            )}
          </button>

          <div className="flex-1">
            <input
              type="range"
              min={0}
              max={duration || 1}
              step={0.1}
              value={currentTime}
              onChange={(e) => {
                const next = parseFloat(e.target.value);
                if (audioRef.current) {
                  audioRef.current.currentTime = next;
                }
                setCurrentTime(next);
              }}
              aria-label="Seek voice note"
              className="w-full accent-rose-500 cursor-pointer"
            />
            <p
              className="text-xs opacity-75 mt-1"
              style={{
                fontFamily: font.bodyFont,
                fontSize: `calc(${textSize.bodyText} * 0.78)`,
                color: surface.textSecondary,
              }}
            >
              {playing ? 'Playing voice keepsake…' : 'Press play to listen'}
            </p>
          </div>
        </div>
      </ParallaxCard>
    </motion.section>
  );
}
