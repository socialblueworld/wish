import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { motion } from 'motion/react';
import { Delete, HelpCircle, KeyRound, Lock, Sparkles } from 'lucide-react';
import type {
  FontPairing,
  SurfaceTokens,
  TextSizeScale,
  ThemePalette,
} from '../../constants/themes';
import type { SecretLockConfig } from '../../types/surprise';
import { verifySecretCode } from '../../utils/lockCrypto';
import { ParallaxCard } from './ParallaxCard';

interface SecretUnlockScreenProps {
  recipientName: string;
  lockConfig: SecretLockConfig;
  theme: ThemePalette;
  surface?: SurfaceTokens;
  font: FontPairing;
  textSize: TextSizeScale;
  onUnlock: () => void;
}

export function SecretUnlockScreen({
  recipientName,
  lockConfig,
  theme,
  surface,
  font,
  textSize,
  onUnlock,
}: SecretUnlockScreenProps) {
  const isLight = Boolean(surface?.isLightPaper);
  const cardBg = surface?.cardBg || theme.cardBg;
  const cardBorder = surface?.cardBorder || theme.cardBorder;
  const cardShadow = surface?.cardShadow || theme.cardGlow;
  const textPrimary = surface?.textPrimary || theme.textPrimary;
  const textSecondary = surface?.textSecondary || theme.textSecondary;
  const textAccent = surface?.textAccent || theme.textAccent;
  const subtleBg = surface?.subtleSurface || 'rgba(255,255,255,0.06)';
  const radiusClass = surface?.radiusClass || 'rounded-3xl';

  const [pinDigits, setPinDigits] = useState('');
  const [dateInput, setDateInput] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [shakeTick, setShakeTick] = useState(0);
  const [showHint, setShowHint] = useState(false);
  const [checking, setChecking] = useState(false);

  const attemptVerify = useCallback(
    async (candidate: string) => {
      if (!candidate.trim() || checking) return;
      setChecking(true);
      setErrorMsg(null);
      try {
        const ok = await verifySecretCode(candidate, lockConfig.salt, lockConfig.hash);
        if (ok) {
          onUnlock();
        } else {
          setShakeTick((t) => t + 1);
          setErrorMsg(
            lockConfig.mode === 'pin'
              ? 'That PIN did not match. Try again.'
              : 'That date did not match. Try again.'
          );
          if (lockConfig.mode === 'pin') {
            setPinDigits('');
          }
        }
      } finally {
        setChecking(false);
      }
    },
    [checking, lockConfig.hash, lockConfig.mode, lockConfig.salt, onUnlock]
  );

  const pressDigit = useCallback(
    (d: string) => {
      if (checking || lockConfig.mode !== 'pin') return;
      setErrorMsg(null);
      setPinDigits((prev) => {
        if (prev.length >= 4) return prev;
        const next = prev + d;
        if (next.length === 4) {
          window.setTimeout(() => {
            void attemptVerify(next);
          }, 120);
        }
        return next;
      });
    },
    [attemptVerify, checking, lockConfig.mode]
  );

  const backspaceDigit = useCallback(() => {
    setErrorMsg(null);
    setPinDigits((prev) => prev.slice(0, -1));
  }, []);

  useEffect(() => {
    if (lockConfig.mode !== 'pin') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (/^[0-9]$/.test(e.key)) {
        pressDigit(e.key);
      } else if (e.key === 'Backspace') {
        backspaceDigit();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [backspaceDigit, lockConfig.mode, pressDigit]);

  const handleDateSubmit = (e: FormEvent) => {
    e.preventDefault();
    void attemptVerify(dateInput);
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center px-5 py-10 relative">
      <ParallaxCard
        tiltMax={3}
        shiftMax={4}
        glareOpacity={isLight ? 0.02 : 0.07}
        className={`relative max-w-md w-full ${radiusClass} p-7 sm:p-9 border text-center overflow-hidden`}
        style={{
          backgroundColor: cardBg,
          borderColor: cardBorder,
          boxShadow: cardShadow,
          borderStyle: surface?.designId === 'scrapbook-polaroid' ? 'dashed' : 'solid',
        }}
      >
        <motion.div
          key={shakeTick}
          animate={
            shakeTick > 0
              ? { x: [0, -10, 10, -7, 7, -3, 3, 0] }
              : { x: 0 }
          }
          transition={{ duration: 0.42, ease: 'easeInOut' }}
        >
          <div
            className="w-12 h-12 mx-auto mb-5 rounded-2xl flex items-center justify-center border"
            style={{
              borderColor: cardBorder,
              backgroundColor: subtleBg,
            }}
          >
            <Lock className="w-5 h-5" style={{ color: textAccent }} aria-hidden="true" />
          </div>

          {recipientName && (
            <p
              className="text-xs tracking-wide mb-2 opacity-85"
              style={{ color: textAccent, fontFamily: font.bodyFont }}
            >
              Private Keepsake for {recipientName}
            </p>
          )}

          <h1
            className="font-semibold tracking-tight text-balance mb-2"
            style={{
              fontFamily: font.displayFont,
              fontSize: 'clamp(1.6rem, 3.2vw, 2.2rem)',
              color: textPrimary,
            }}
          >
            {lockConfig.mode === 'pin' ? 'Enter Secret PIN' : 'Enter Our Special Date'}
          </h1>

          <p
            className="mb-6 opacity-85 leading-relaxed"
            style={{
              fontFamily: font.bodyFont,
              fontSize: textSize.bodyText,
              color: textSecondary,
            }}
          >
            {lockConfig.mode === 'pin'
              ? 'Type the 4-digit keepsake code to open this surprise.'
              : 'Choose the special date to unlock this surprise.'}
          </p>

          {lockConfig.mode === 'pin' ? (
            <div className="space-y-5">
              {/* 4-slot PIN indicator */}
              <div
                className="flex items-center justify-center gap-3.5"
                aria-label={`${pinDigits.length} of 4 digits entered`}
              >
                {[0, 1, 2, 3].map((slot) => {
                  const filled = slot < pinDigits.length;
                  return (
                    <div
                      key={slot}
                      className="w-12 h-14 rounded-2xl border flex items-center justify-center text-xl font-semibold tabular-nums transition-transform"
                      style={{
                        backgroundColor: filled ? subtleBg : 'transparent',
                        borderColor: filled ? textAccent : cardBorder,
                        color: textPrimary,
                        transform: filled ? 'scale(1.04)' : 'scale(1)',
                      }}
                    >
                      {filled ? '•' : ''}
                    </div>
                  );
                })}
              </div>

              {/* Tactile Keypad */}
              <div className="grid grid-cols-3 gap-2.5 max-w-[260px] mx-auto">
                {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                  <button
                    key={digit}
                    type="button"
                    onClick={() => pressDigit(digit)}
                    disabled={checking}
                    className="h-12 rounded-2xl border text-base font-medium tabular-nums transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-white cursor-pointer"
                    style={{
                      borderColor: cardBorder,
                      backgroundColor: subtleBg,
                      color: textPrimary,
                    }}
                  >
                    {digit}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    setErrorMsg(null);
                    setPinDigits('');
                  }}
                  className="h-12 rounded-2xl border text-xs font-medium transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-white cursor-pointer"
                  style={{
                    borderColor: cardBorder,
                    backgroundColor: 'transparent',
                    color: textSecondary,
                  }}
                >
                  Clear
                </button>
                <button
                  type="button"
                  onClick={() => pressDigit('0')}
                  disabled={checking}
                  className="h-12 rounded-2xl border text-base font-medium tabular-nums transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-white cursor-pointer"
                  style={{
                    borderColor: cardBorder,
                    backgroundColor: subtleBg,
                    color: textPrimary,
                  }}
                >
                  0
                </button>
                <button
                  type="button"
                  onClick={backspaceDigit}
                  aria-label="Delete last digit"
                  className="h-12 rounded-2xl border flex items-center justify-center transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-white cursor-pointer"
                  style={{
                    borderColor: cardBorder,
                    backgroundColor: 'transparent',
                    color: textSecondary,
                  }}
                >
                  <Delete className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleDateSubmit} className="space-y-4">
              <div className="relative">
                <KeyRound
                  className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 opacity-70"
                  style={{ color: textAccent }}
                  aria-hidden="true"
                />
                <input
                  type="date"
                  required
                  value={dateInput}
                  onChange={(e) => {
                    setErrorMsg(null);
                    setDateInput(e.target.value);
                  }}
                  aria-label="Special date unlock"
                  className="w-full pl-11 pr-4 py-3.5 rounded-2xl border text-sm sm:text-base tabular-nums focus:outline-none focus-visible:outline-2 focus-visible:outline-white"
                  style={{
                    backgroundColor: subtleBg,
                    borderColor: cardBorder,
                    color: textPrimary,
                    colorScheme: isLight ? 'light' : 'dark',
                  }}
                />
              </div>

              <button
                type="submit"
                disabled={checking || !dateInput}
                className="w-full py-3.5 px-6 rounded-2xl font-medium text-sm sm:text-base inline-flex items-center justify-center gap-2 transition-transform active:scale-95 disabled:opacity-50 cursor-pointer"
                style={{
                  background: isLight ? textPrimary : theme.buttonBg,
                  color: isLight ? '#FAF6F0' : theme.buttonText,
                  boxShadow: isLight ? cardShadow : theme.buttonGlow,
                }}
              >
                <Sparkles className="w-4 h-4" aria-hidden="true" />
                <span>{checking ? 'Checking…' : 'Unlock Surprise'}</span>
              </button>
            </form>
          )}

          {errorMsg && (
            <p
              role="alert"
              className={`mt-4 text-xs sm:text-sm font-medium rounded-xl px-3.5 py-2 border ${
                isLight
                  ? 'text-red-800 bg-red-100/90 border-red-300'
                  : 'text-rose-200 bg-rose-500/20 border-rose-300/30'
              }`}
            >
              {errorMsg}
            </p>
          )}

          {lockConfig.hint && lockConfig.hint.trim().length > 0 && (
            <div
              className="mt-5 pt-4 border-t"
              style={{ borderColor: surface?.dividerColor || 'rgba(255,255,255,0.1)' }}
            >
              {showHint ? (
                <p
                  className="text-xs sm:text-sm opacity-90 italic"
                  style={{ color: textAccent }}
                >
                  Hint: {lockConfig.hint}
                </p>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowHint(true)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium opacity-80 hover:opacity-100 transition-opacity cursor-pointer"
                  style={{ color: textAccent }}
                >
                  <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Need a gentle hint?</span>
                </button>
              )}
            </div>
          )}
        </motion.div>
      </ParallaxCard>
    </div>
  );
}
