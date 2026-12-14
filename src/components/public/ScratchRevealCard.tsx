import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Eraser, Heart, RotateCcw, Sparkles } from 'lucide-react';
import type { FontPairing, SurfaceTokens, TextSizeScale } from '../../constants/themes';
import type { ScratchNoteConfig, SurpriseSounds } from '../../types/surprise';
import { soundEngine } from '../../utils/soundEngine';
import { ParallaxCard } from './ParallaxCard';

interface ScratchRevealCardProps {
  scratchNote: ScratchNoteConfig;
  sounds?: SurpriseSounds;
  surface: SurfaceTokens;
  font: FontPairing;
  textSize: TextSizeScale;
  compact?: boolean;
}

export function ScratchRevealCard({
  scratchNote,
  sounds,
  surface,
  font,
  textSize,
  compact = false,
}: ScratchRevealCardProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const isDrawingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const strokeCountRef = useRef(0);

  const [revealed, setRevealed] = useState(false);
  const [scratchPct, setScratchPct] = useState(0);

  const paintFoil = useCallback(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const rect = container.getBoundingClientRect();
    const width = Math.max(Math.round(rect.width), 280);
    const height = Math.max(Math.round(rect.height), 190);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = width * dpr;
    canvas.height = height * dpr;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = 'source-over';

    // Metallic foil gradient (warm champagne-gold on paper/editorial, rose-metallic on dark themes)
    const grad = ctx.createLinearGradient(0, 0, width, height);
    if (surface.isLightPaper) {
      grad.addColorStop(0, '#d8b779');
      grad.addColorStop(0.32, '#f3dfa8');
      grad.addColorStop(0.68, '#c59d56');
      grad.addColorStop(1, '#e8cf8e');
    } else {
      grad.addColorStop(0, '#d6a5b8');
      grad.addColorStop(0.32, '#f2d3df');
      grad.addColorStop(0.65, '#c98ca6');
      grad.addColorStop(1, '#e8bece');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
    ctx.lineWidth = 1;
    for (let i = -height; i < width + height; i += 14) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + height * 0.55, height);
      ctx.stroke();
    }

    for (let i = 0; i < 400; i++) {
      const sx = Math.random() * width;
      const sy = Math.random() * height;
      ctx.fillStyle =
        i % 2 === 0 ? 'rgba(255,255,255,0.22)' : 'rgba(90,24,61,0.08)';
      ctx.fillRect(sx, sy, 2, 2);
    }

    ctx.fillStyle = surface.isLightPaper ? '#3a2710' : '#4a1531';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '600 15px "DM Sans", system-ui, sans-serif';
    ctx.fillText(
      scratchNote.coverLabel || 'Scratch gently to reveal a secret note',
      width / 2,
      height / 2
    );

    setRevealed(false);
    setScratchPct(0);
    strokeCountRef.current = 0;
  }, [scratchNote.coverLabel, surface.isLightPaper]);

  useEffect(() => {
    paintFoil();
    const ro = new ResizeObserver(() => {
      if (!revealed) {
        paintFoil();
      }
    });
    if (containerRef.current) {
      ro.observe(containerRef.current);
    }
    return () => ro.disconnect();
  }, [paintFoil, revealed]);

  const measureScratched = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || revealed) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const { width, height } = canvas;
    if (!width || !height) return;

    const pixels = ctx.getImageData(0, 0, width, height).data;
    let cleared = 0;
    let sampled = 0;
    for (let i = 3; i < pixels.length; i += 64) {
      sampled++;
      if (pixels[i] < 40) cleared++;
    }
    const pct = sampled > 0 ? Math.round((cleared / sampled) * 100) : 0;
    setScratchPct(pct);
    if (pct >= 52) {
      setRevealed(true);
      soundEngine.playSlot('teddyReveal', sounds);
    }
  }, [revealed, sounds]);

  const scratchAt = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas || revealed) return;
    const rect = canvas.getBoundingClientRect();
    const ctx = canvas.getContext('2d');
    if (!ctx || !rect.width || !rect.height) return;

    const dpr = canvas.width / rect.width;
    const x = (clientX - rect.left) * dpr;
    const y = (clientY - rect.top) * dpr;
    const radius = 24 * dpr;

    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'destination-out';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = radius * 1.9;

    const last = lastPointRef.current;
    if (last) {
      ctx.beginPath();
      ctx.moveTo(last.x, last.y);
      ctx.lineTo(x, y);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    lastPointRef.current = { x, y };
    strokeCountRef.current += 1;
    if (strokeCountRef.current % 6 === 0) {
      measureScratched();
    }
  };

  if (!scratchNote.secretText?.trim()) return null;

  return (
    <motion.section
      initial={{ opacity: 0, y: 26 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
      className={
        compact
          ? 'w-full h-full flex flex-col justify-between text-center'
          : 'w-full max-w-2xl mx-auto px-4 sm:px-6 py-10 text-center'
      }
      aria-label="Scratch to reveal note"
    >
      <div className="mb-5">
        <h2
          className="font-semibold tracking-tight text-balance mb-1.5"
          style={{
            fontFamily: font.displayFont,
            fontSize: compact ? 'clamp(1.35rem, 2.4vw, 1.85rem)' : textSize.sectionHeading,
            color: surface.textPrimary,
          }}
        >
          {scratchNote.heading || 'A Hidden Keepsake Note'}
        </h2>
        <p
          className="text-xs sm:text-sm opacity-85"
          style={{ fontFamily: font.bodyFont, color: surface.textAccent }}
        >
          {revealed
            ? 'Secret note revealed ✨'
            : scratchPct > 0
              ? `Scratched ${scratchPct}% — keep going`
              : 'Use your finger or cursor to scratch off the foil'}
        </p>
      </div>

      <ParallaxCard
        tiltMax={2.5}
        shiftMax={4}
        glareOpacity={surface.isLightPaper ? 0.02 : 0.05}
        className={`relative ${surface.radiusClass} p-4 sm:p-5 border overflow-hidden`}
        style={{
          backgroundColor: surface.cardBg,
          borderColor: surface.cardBorder,
          boxShadow: surface.cardShadow,
          borderStyle: surface.designId === 'scrapbook-polaroid' ? 'dashed' : 'solid',
        }}
      >
        <div
          ref={containerRef}
          className="relative min-h-[190px] sm:min-h-[210px] rounded-2xl overflow-hidden flex items-center justify-center p-6 sm:p-8 select-none border"
          style={{
            background: surface.subtleSurface,
            borderColor: surface.cardBorder,
          }}
        >
          {/* Underlying Secret Note */}
          <div className="relative z-0 max-w-lg mx-auto space-y-3">
            <Heart
              className="w-6 h-6 mx-auto"
              style={{ color: surface.textAccent, fill: surface.textAccent }}
              aria-hidden="true"
            />
            <p
              className="leading-relaxed whitespace-pre-line font-medium"
              style={{
                fontFamily: font.displayFont,
                fontSize: 'clamp(1.1rem, 2.3vw, 1.45rem)',
                color: surface.textPrimary,
              }}
            >
              {scratchNote.secretText}
            </p>
          </div>

          <motion.canvas
            ref={canvasRef}
            animate={{ opacity: revealed ? 0 : 1 }}
            transition={{ duration: 0.55, ease: 'easeOut' }}
            onPointerDown={(e) => {
              if (revealed) return;
              isDrawingRef.current = true;
              lastPointRef.current = null;
              e.currentTarget.setPointerCapture(e.pointerId);
              scratchAt(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (!isDrawingRef.current || revealed) return;
              scratchAt(e.clientX, e.clientY);
            }}
            onPointerUp={() => {
              isDrawingRef.current = false;
              lastPointRef.current = null;
              measureScratched();
            }}
            onPointerCancel={() => {
              isDrawingRef.current = false;
              lastPointRef.current = null;
            }}
            className={`absolute inset-0 w-full h-full z-10 touch-none ${
              revealed ? 'pointer-events-none' : 'cursor-crosshair'
            }`}
            aria-label="Scratchable metallic foil surface"
          />
        </div>

        <div className="mt-4 flex items-center justify-center gap-3">
          {!revealed ? (
            <button
              type="button"
              onClick={() => {
                setRevealed(true);
                soundEngine.playSlot('teddyReveal', sounds);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium border transition-colors cursor-pointer"
              style={{
                borderColor: surface.cardBorder,
                backgroundColor: surface.subtleSurface,
                color: surface.textSecondary,
              }}
            >
              <Eraser className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reveal Note</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={paintFoil}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium border transition-colors cursor-pointer"
              style={{
                borderColor: surface.cardBorder,
                backgroundColor: surface.subtleSurface,
                color: surface.textSecondary,
              }}
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Scratch Again</span>
            </button>
          )}
          {revealed && (
            <span
              className="inline-flex items-center gap-1 text-xs"
              style={{ color: surface.textAccent }}
            >
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Unlocked</span>
            </span>
          )}
        </div>
      </ParallaxCard>
    </motion.section>
  );
}
