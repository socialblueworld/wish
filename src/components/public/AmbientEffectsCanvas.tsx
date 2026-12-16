import { useEffect, useRef } from 'react';
import type { SurfaceTokens, ThemePalette } from '../../constants/themes';
import type { AmbientEffectId, OccasionId, RecipientRelationId } from '../../types/surprise';

interface AmbientEffectsCanvasProps {
  effect?: AmbientEffectId;
  occasion: OccasionId;
  relation?: RecipientRelationId;
  theme: ThemePalette;
  surface: SurfaceTokens;
}

export function resolveEffectiveAmbientEffect(
  effect: AmbientEffectId | undefined,
  occasion: OccasionId,
  surface: SurfaceTokens,
  relation?: RecipientRelationId
): Exclude<AmbientEffectId, 'auto'> {
  if (effect && effect !== 'auto') return effect;

  if (
    relation === 'friend' ||
    occasion === 'friendship' ||
    surface.designId === 'retro-mixtape'
  ) {
    return 'fireworks';
  }
  if (relation === 'brother' || relation === 'sibling') {
    return 'confetti';
  }
  if (relation === 'father' || relation === 'parents') {
    return 'fireflies';
  }
  if (relation === 'mother' || relation === 'sister') {
    return 'sakura';
  }
  if (relation === 'boyfriend') {
    return 'starlight';
  }
  if (relation === 'girlfriend') {
    return 'hearts';
  }

  if (occasion === 'birthday') return 'confetti';
  if (occasion === 'gratitude' || surface.designId === 'scrapbook-polaroid') return 'sakura';
  if (
    occasion === 'anniversary' ||
    occasion === 'celebration' ||
    surface.designId === 'minimal-bento'
  ) {
    return 'starlight';
  }
  return 'hearts';
}

export function AmbientEffectsCanvas({
  effect,
  occasion,
  relation,
  theme,
  surface,
}: AmbientEffectsCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const mode = resolveEffectiveAmbientEffect(effect, occasion, surface, relation);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', handleResize);

    const palette = surface.isLightPaper
      ? [surface.textAccent, '#d97757', '#c28b5e', '#9d4edd']
      : [...theme.particleColors, theme.textAccent];

    const count = mode === 'starlight' ? 46 : mode === 'fireflies' ? 32 : 36;
    const particles = Array.from({ length: count }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      size: 4 + Math.random() * 7,
      vx: (Math.random() - 0.5) * (mode === 'sakura' ? 0.9 : 0.45),
      vy:
        mode === 'hearts'
          ? -(0.35 + Math.random() * 0.65)
          : mode === 'fireflies'
            ? (Math.random() - 0.5) * 0.35
            : 0.45 + Math.random() * 0.85,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.035,
      phase: Math.random() * Math.PI * 2,
      color: palette[i % palette.length],
    }));

    let shootingStar = {
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      life: 0,
      cooldown: 110,
    };

    interface FireworkRocket {
      x: number;
      y: number;
      vy: number;
      targetY: number;
      color: string;
      cooldown: number;
      active: boolean;
    }
    interface FireworkSpark {
      x: number;
      y: number;
      vx: number;
      vy: number;
      life: number;
      size: number;
      color: string;
    }
    const rockets: FireworkRocket[] =
      mode === 'fireworks'
        ? Array.from({ length: 3 }, (_, idx) => ({
            x: width * (0.2 + Math.random() * 0.6),
            y: height + 20,
            vy: -(7.5 + Math.random() * 3.5),
            targetY: height * (0.18 + Math.random() * 0.28),
            color: palette[idx % palette.length],
            cooldown: idx * 38,
            active: false,
          }))
        : [];
    const fireworkSparks: FireworkSpark[] = [];

    let rafId = 0;
    let tick = 0;

    const drawHeart = (x: number, y: number, s: number, rot: number, alpha: number, color: string) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, s * 0.35);
      ctx.bezierCurveTo(-s * 0.55, -s * 0.25, -s * 0.95, s * 0.35, 0, s * 0.95);
      ctx.bezierCurveTo(s * 0.95, s * 0.35, s * 0.55, -s * 0.25, 0, s * 0.35);
      ctx.fill();
      ctx.restore();
    };

    const drawPetal = (x: number, y: number, s: number, rot: number, alpha: number, color: string) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.scale(1, 0.55 + Math.sin(tick * 0.04 + rot) * 0.35);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(0, 0, s * 0.75, s * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    const drawStar = (x: number, y: number, s: number, alpha: number, color: string) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, -s);
      ctx.quadraticCurveTo(0, 0, s, 0);
      ctx.quadraticCurveTo(0, 0, 0, s);
      ctx.quadraticCurveTo(0, 0, -s, 0);
      ctx.quadraticCurveTo(0, 0, 0, -s);
      ctx.fill();
      ctx.restore();
    };

    const render = () => {
      tick += 1;
      ctx.clearRect(0, 0, width, height);
      const baseAlpha = surface.isLightPaper ? 0.32 : 0.42;

      for (const p of particles) {
        p.phase += 0.025;
        p.rot += p.vRot;

        if (mode === 'fireflies') {
          p.x += Math.cos(p.phase * 0.7) * 0.45 + p.vx;
          p.y += Math.sin(p.phase * 0.9) * 0.45 + p.vy;
        } else if (mode === 'sakura') {
          p.x += 0.45 + Math.sin(p.phase) * 0.55;
          p.y += p.vy;
        } else if (mode === 'starlight') {
          p.x += p.vx * 0.2;
          p.y += p.vy * 0.12;
        } else {
          p.x += p.vx + Math.sin(p.phase) * 0.32;
          p.y += p.vy;
        }

        // Wrap around viewport
        if (p.y < -30) {
          p.y = height + 25;
          p.x = Math.random() * width;
        } else if (p.y > height + 30) {
          p.y = -25;
          p.x = Math.random() * width;
        }
        if (p.x < -30) p.x = width + 25;
        if (p.x > width + 30) p.x = -25;

        const pulseAlpha = baseAlpha * (0.55 + Math.sin(p.phase * 1.4) * 0.45);

        if (mode === 'hearts') {
          drawHeart(p.x, p.y, p.size * 1.1, Math.sin(p.phase) * 0.2, pulseAlpha, p.color);
        } else if (mode === 'sakura') {
          drawPetal(p.x, p.y, p.size * 1.15, p.rot, baseAlpha * 0.95, p.color);
        } else if (mode === 'fireflies') {
          ctx.save();
          const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size * 2.2);
          grad.addColorStop(0, p.color);
          grad.addColorStop(1, 'transparent');
          ctx.globalAlpha = pulseAlpha;
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * 2.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (mode === 'starlight' || mode === 'fireworks') {
          drawStar(p.x, p.y, p.size * 0.65, pulseAlpha * (mode === 'fireworks' ? 0.75 : 1.1), p.color);
        } else {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.scale(1, Math.cos(p.phase * 2));
          ctx.globalAlpha = baseAlpha;
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size * 0.45, -p.size * 0.22, p.size * 0.9, p.size * 0.44);
          ctx.restore();
        }
      }

      // Sky-rockets and bursting sparks in fireworks mode
      if (mode === 'fireworks') {
        for (const r of rockets) {
          if (!r.active) {
            r.cooldown -= 1;
            if (r.cooldown <= 0) {
              r.active = true;
              r.x = width * (0.14 + Math.random() * 0.72);
              r.y = height + 10;
              r.vy = -(7.5 + Math.random() * 3.2);
              r.targetY = height * (0.15 + Math.random() * 0.3);
              r.color = palette[Math.floor(Math.random() * palette.length)];
            }
          } else {
            r.y += r.vy;
            ctx.save();
            const trailGrad = ctx.createLinearGradient(r.x, r.y, r.x, r.y + 28);
            trailGrad.addColorStop(0, r.color);
            trailGrad.addColorStop(1, 'transparent');
            ctx.strokeStyle = trailGrad;
            ctx.globalAlpha = surface.isLightPaper ? 0.55 : 0.85;
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.moveTo(r.x, r.y);
            ctx.lineTo(r.x, r.y + 28);
            ctx.stroke();
            ctx.restore();

            if (r.y <= r.targetY) {
              r.active = false;
              r.cooldown = 75 + Math.floor(Math.random() * 85);
              const sparkCount = 18;
              for (let sIdx = 0; sIdx < sparkCount; sIdx++) {
                const ang = (sIdx / sparkCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
                const spd = 2.1 + Math.random() * 3.4;
                fireworkSparks.push({
                  x: r.x,
                  y: r.y,
                  vx: Math.cos(ang) * spd,
                  vy: Math.sin(ang) * spd,
                  life: 1,
                  size: 2.2 + Math.random() * 2.4,
                  color: palette[(sIdx + Math.floor(Math.random() * palette.length)) % palette.length],
                });
              }
            }
          }
        }

        for (let i = fireworkSparks.length - 1; i >= 0; i--) {
          const sp = fireworkSparks[i];
          sp.x += sp.vx;
          sp.y += sp.vy;
          sp.vx *= 0.97;
          sp.vy = sp.vy * 0.97 + 0.055;
          sp.life -= 0.018;

          if (sp.life <= 0) {
            fireworkSparks.splice(i, 1);
            continue;
          }

          ctx.save();
          ctx.globalAlpha = Math.max(0, sp.life * (surface.isLightPaper ? 0.65 : 0.92));
          ctx.fillStyle = sp.color;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, sp.size * sp.life, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // Periodic shooting star in starlight mode
      if (mode === 'starlight') {
        if (!shootingStar.active) {
          shootingStar.cooldown -= 1;
          if (shootingStar.cooldown <= 0) {
            shootingStar = {
              active: true,
              x: Math.random() * width * 0.7,
              y: Math.random() * height * 0.35,
              vx: 9 + Math.random() * 4,
              vy: 4 + Math.random() * 2.5,
              life: 1,
              cooldown: 160 + Math.floor(Math.random() * 140),
            };
          }
        } else {
          shootingStar.x += shootingStar.vx;
          shootingStar.y += shootingStar.vy;
          shootingStar.life -= 0.028;

          ctx.save();
          ctx.globalAlpha = Math.max(0, shootingStar.life * (surface.isLightPaper ? 0.45 : 0.8));
          const grad = ctx.createLinearGradient(
            shootingStar.x,
            shootingStar.y,
            shootingStar.x - shootingStar.vx * 8,
            shootingStar.y - shootingStar.vy * 8
          );
          grad.addColorStop(0, theme.textAccent);
          grad.addColorStop(1, 'transparent');
          ctx.strokeStyle = grad;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(shootingStar.x, shootingStar.y);
          ctx.lineTo(
            shootingStar.x - shootingStar.vx * 8,
            shootingStar.y - shootingStar.vy * 8
          );
          ctx.stroke();
          ctx.restore();

          if (shootingStar.life <= 0) {
            shootingStar.active = false;
          }
        }
      }

      rafId = window.requestAnimationFrame(render);
    };

    render();

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
    };
  }, [mode, surface.isLightPaper, surface.textAccent, theme.particleColors, theme.textAccent]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 z-[1] pointer-events-none w-full h-full"
    />
  );
}
