import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, Download, FileCode, Heart, X } from 'lucide-react';
import { OCCASION_TEMPLATES, resolveThemePalette } from '../../constants/themes';
import type { Surprise } from '../../types/surprise';

interface QrCardModalProps {
  surprise: Surprise;
  onClose: () => void;
}

type PosterStyle = 'theme' | 'cream' | 'midnight';

export function QrCardModal({ surprise, onClose }: QrCardModalProps) {
  const qrCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const theme = resolveThemePalette(surprise.config);
  const occasionLabel =
    OCCASION_TEMPLATES[surprise.config.occasion]?.name || 'Special Keepsake';

  const shareUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/?s=${surprise.slug}`
      : `/?s=${surprise.slug}`;

  const [headline, setHeadline] = useState(
    `For ${surprise.recipientName || 'Someone Special'}`
  );
  const [scanLabel, setScanLabel] = useState('Scan with your camera to open');
  const [posterStyle, setPosterStyle] = useState<PosterStyle>('theme');
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    const canvas = qrCanvasRef.current;
    if (!canvas) return;
    QRCode.toCanvas(
      canvas,
      shareUrl,
      {
        width: 240,
        margin: 2,
        errorCorrectionLevel: 'H',
        color: {
          dark: '#180c14',
          light: '#ffffff',
        },
      },
      () => {}
    );
  }, [shareUrl]);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleDownloadSvg = async () => {
    const svgString = await QRCode.toString(shareUrl, {
      type: 'svg',
      margin: 2,
      errorCorrectionLevel: 'H',
      color: {
        dark: '#180c14',
        light: '#ffffff',
      },
    });
    const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${surprise.slug}-qr.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadPosterPng = async () => {
    setDownloading(true);
    try {
      const width = 1080;
      const height = 1440;
      const poster = document.createElement('canvas');
      poster.width = width;
      poster.height = height;
      const ctx = poster.getContext('2d');
      if (!ctx) return;

      // Background fill
      if (posterStyle === 'cream') {
        ctx.fillStyle = '#fbf6f0';
        ctx.fillRect(0, 0, width, height);
      } else if (posterStyle === 'midnight') {
        const g = ctx.createLinearGradient(0, 0, width, height);
        g.addColorStop(0, '#0f172a');
        g.addColorStop(1, '#1e1b2e');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, width, height);
      } else {
        const g = ctx.createRadialGradient(
          width * 0.3,
          height * 0.25,
          60,
          width * 0.5,
          height * 0.5,
          900
        );
        g.addColorStop(0, theme.heartEmissiveHex);
        g.addColorStop(1, theme.bgHex);
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, width, height);
      }

      const isLight = posterStyle === 'cream';
      const titleColor = isLight ? '#2c1421' : '#fff7fa';
      const subColor = isLight ? '#7c3f58' : theme.textAccent;
      const borderColor = isLight ? 'rgba(124, 63, 88, 0.24)' : 'rgba(255, 255, 255, 0.22)';

      // Inner keepsake border
      ctx.strokeStyle = borderColor;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(56, 56, width - 112, height - 112, 44);
      ctx.stroke();

      // Occasion kicker
      ctx.fillStyle = subColor;
      ctx.textAlign = 'center';
      ctx.font = '600 30px "DM Sans", system-ui, sans-serif';
      ctx.fillText(occasionLabel, width / 2, 175);

      // Headline
      ctx.fillStyle = titleColor;
      ctx.font = '700 66px Georgia, serif';
      ctx.fillText(headline.slice(0, 32), width / 2, 265);

      // Crisp white QR frame
      const qrSize = 540;
      const qrBoxSize = 620;
      const qrBoxX = (width - qrBoxSize) / 2;
      const qrBoxY = 365;

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(qrBoxX, qrBoxY, qrBoxSize, qrBoxSize, 36);
      ctx.fill();

      const offscreenQr = document.createElement('canvas');
      await QRCode.toCanvas(offscreenQr, shareUrl, {
        width: qrSize,
        margin: 1,
        errorCorrectionLevel: 'H',
        color: {
          dark: '#180c14',
          light: '#ffffff',
        },
      });
      ctx.drawImage(offscreenQr, (width - qrSize) / 2, qrBoxY + (qrBoxSize - qrSize) / 2);

      // Scan prompt
      ctx.fillStyle = titleColor;
      ctx.font = '600 36px "DM Sans", system-ui, sans-serif';
      ctx.fillText(scanLabel.slice(0, 44), width / 2, 1085);

      // Lock indicator if enabled
      if (surprise.config.secretLock?.enabled) {
        ctx.fillStyle = subColor;
        ctx.font = '500 26px "DM Sans", system-ui, sans-serif';
        ctx.fillText('Protected with a secret keepsake code', width / 2, 1145);
      }

      // Clean slug footer
      ctx.fillStyle = isLight ? '#64748b' : 'rgba(255,255,255,0.62)';
      ctx.font = '500 24px monospace';
      ctx.fillText(`/?s=${surprise.slug}`, width / 2, 1300);

      const dataUrl = poster.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `${surprise.slug}-keepsake-qr.png`;
      a.click();
    } finally {
      setDownloading(false);
    }
  };

  const previewIsLight = posterStyle === 'cream';

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="QR keepsake card generator"
    >
      <div
        className="w-full max-w-3xl rounded-2xl border border-slate-800 bg-slate-900 p-6 sm:p-7 shadow-2xl grid grid-cols-1 md:grid-cols-12 gap-6 items-center"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Left: Printable Poster Preview */}
        <div className="md:col-span-5 flex justify-center">
          <div
            className="w-full max-w-[280px] aspect-[3/4] rounded-3xl p-5 border flex flex-col items-center justify-between text-center shadow-2xl"
            style={{
              background:
                posterStyle === 'cream'
                  ? '#fbf6f0'
                  : posterStyle === 'midnight'
                    ? 'linear-gradient(155deg, #0f172a 0%, #1e1b2e 100%)'
                    : theme.bgGradient,
              borderColor: previewIsLight
                ? 'rgba(124, 63, 88, 0.25)'
                : theme.cardBorder,
              color: previewIsLight ? '#2c1421' : '#fff7fa',
            }}
          >
            <div className="space-y-1 pt-1">
              <p
                className="text-[11px] font-medium tracking-wide"
                style={{ color: previewIsLight ? '#7c3f58' : theme.textAccent }}
              >
                {occasionLabel}
              </p>
              <h3 className="font-serif text-xl font-semibold leading-tight text-balance">
                {headline || surprise.recipientName}
              </h3>
            </div>

            <div className="bg-white p-2.5 rounded-2xl shadow-md">
              <canvas
                ref={qrCanvasRef}
                className="w-36 h-36 sm:w-40 sm:h-40 block"
                aria-label={`QR code for ${shareUrl}`}
              />
            </div>

            <div className="space-y-1 pb-1">
              <div className="flex items-center justify-center gap-1.5 text-xs font-medium">
                <Heart
                  className="w-3.5 h-3.5"
                  style={{
                    color: previewIsLight ? '#be123c' : theme.textAccent,
                    fill: previewIsLight ? '#be123c' : theme.textAccent,
                  }}
                  aria-hidden="true"
                />
                <span>{scanLabel}</span>
              </div>
              <p className="text-[10px] font-mono opacity-65">/?s={surprise.slug}</p>
            </div>
          </div>
        </div>

        {/* Right: Controls & Exports */}
        <div className="md:col-span-7 space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-white">QR Keepsake Card</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Print or tuck this scannable QR card inside a gift box, bouquet, or greeting card.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl border border-slate-800 text-slate-400 hover:text-white cursor-pointer"
              aria-label="Close QR card generator"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Card Headline
              </label>
              <input
                type="text"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-rose-400"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Scan Prompt
              </label>
              <input
                type="text"
                value={scanLabel}
                onChange={(e) => setScanLabel(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-rose-400"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Poster Finish
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'theme', label: 'Theme Glow' },
                    { id: 'cream', label: 'Warm Paper' },
                    { id: 'midnight', label: 'Midnight' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPosterStyle(opt.id)}
                    className={`py-2 px-3 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${
                      posterStyle === opt.id
                        ? 'border-rose-400 bg-slate-800 text-white'
                        : 'border-slate-800 bg-slate-950 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="rounded-xl bg-slate-950 border border-slate-800 px-3.5 py-2.5 flex items-center justify-between gap-2">
            <span className="text-xs font-mono text-slate-300 truncate">{shareUrl}</span>
            <button
              type="button"
              onClick={handleCopy}
              className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 inline-flex items-center gap-1 shrink-0 cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={handleDownloadPosterPng}
              disabled={downloading}
              className="flex-1 min-w-[170px] px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white text-sm font-medium inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>{downloading ? 'Rendering PNG…' : 'Download PNG Card'}</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadSvg}
              className="px-4 py-2.5 rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-100 text-sm font-medium inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <FileCode className="w-4 h-4" aria-hidden="true" />
              <span>QR SVG</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
