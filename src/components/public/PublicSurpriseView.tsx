import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Flame, Heart, Sparkles, X } from 'lucide-react';
import {
  DEFAULT_SURPRISE_CONFIG,
  FONTS,
  OCCASION_TEMPLATES,
  TEXT_SIZES,
  resolveSurfaceTokens,
  resolveThemePalette,
} from '../../constants/themes';
import type { Surprise, SurpriseConfig, SurprisePageToggles } from '../../types/surprise';
import { soundEngine } from '../../utils/soundEngine';
import { EnvelopeTeddyScene, type EnvelopeStage } from '../three/EnvelopeTeddyScene';
import { GiftBoxScene, type GiftBoxStage } from '../three/GiftBoxScene';
import { RomanticBackdropCanvas } from '../three/RomanticBackdropCanvas';
import { SkyLanternScene, type LanternStage } from '../three/SkyLanternScene';
import { WelcomeHeartCanvas } from '../three/WelcomeHeartCanvas';
import { BalloonPopScene } from './BalloonPopScene';
import { ElapsedStoryCounter } from './ElapsedStoryCounter';
import { HeartConfettiCanvas } from './HeartConfettiCanvas';
import { MilestoneTimeline } from './MilestoneTimeline';
import { OpenWhenCapsules } from './OpenWhenCapsules';
import { PageTurnTransition } from './PageTurnTransition';
import { ParallaxCard } from './ParallaxCard';
import { PhotoMemoriesCarousel } from './PhotoMemoriesCarousel';
import { PolaroidStackGallery } from './PolaroidStackGallery';
import { ScratchRevealCard } from './ScratchRevealCard';
import { SecretUnlockScreen } from './SecretUnlockScreen';
import { SoundControlBar } from './SoundControlBar';
import { VoiceCassettePlayer } from './VoiceCassettePlayer';

interface PublicSurpriseViewProps {
  surprise: Surprise;
}

type ScenePhase = 'lock' | 'welcome' | 'envelope' | 'story' | 'exited';

function getInitialPhase(config: SurpriseConfig, pages: SurprisePageToggles): ScenePhase {
  if (config.secretLock?.enabled && config.secretLock?.hash) return 'lock';
  if (pages.welcome) return 'welcome';
  if (pages.envelope) return 'envelope';
  return 'story';
}

export function PublicSurpriseView({ surprise }: PublicSurpriseViewProps) {
  const { config, photos, recipientName } = surprise;
  const theme = resolveThemePalette(config);
  const surface = resolveSurfaceTokens(config, theme);
  const font = FONTS[config.font] || FONTS.elegant;
  const textSize = TEXT_SIZES[config.textSize] || TEXT_SIZES.medium;
  const pages: SurprisePageToggles = {
    ...DEFAULT_SURPRISE_CONFIG.pages,
    ...(config.pages || {}),
  };

  const revealStyle = config.revealStyle || 'envelope';
  const occasionLabel = OCCASION_TEMPLATES[config.occasion]?.name || 'Keepsake';
  const isStoryLightPaper = phaseAwareIsLight();

  const [phase, setPhase] = useState<ScenePhase>(() => getInitialPhase(config, pages));
  const [isLeavingWelcome, setIsLeavingWelcome] = useState(false);
  const [envelopeStage, setEnvelopeStage] = useState<EnvelopeStage>('idle');
  const [giftStage, setGiftStage] = useState<GiftBoxStage>('idle');
  const [lanternStage, setLanternStage] = useState<LanternStage>('idle');
  const [hasInteracted, setHasInteracted] = useState(false);
  const [showFinalModal, setShowFinalModal] = useState(false);
  const [confettiActive, setConfettiActive] = useState(false);

  const timersRef = useRef<number[]>([]);

  function phaseAwareIsLight() {
    return surface.isLightPaper;
  }

  const clearSequenceTimers = () => {
    timersRef.current.forEach((t) => window.clearTimeout(t));
    timersRef.current = [];
  };

  useEffect(() => {
    soundEngine.configureBgMusic(
      config.sounds?.backgroundMusic,
      config.sounds?.bgMusicVolume ?? 0.35
    );
    return () => {
      clearSequenceTimers();
    };
  }, [config.sounds?.backgroundMusic, config.sounds?.bgMusicVolume]);

  useEffect(() => {
    return () => {
      soundEngine.stopPreviousSfx();
      soundEngine.stopBgMusic();
    };
  }, []);

  const handleUnlock = () => {
    setHasInteracted(true);
    soundEngine.playSlot('enterSurprise', config.sounds);
    soundEngine.playBgMusic();
    if (pages.welcome) {
      setPhase('welcome');
    } else if (pages.envelope) {
      setPhase('envelope');
    } else {
      setPhase('story');
    }
  };

  const handleEnterSurprise = () => {
    if (isLeavingWelcome) return;
    setHasInteracted(true);
    setIsLeavingWelcome(true);
    soundEngine.playSlot('enterSurprise', config.sounds);
    soundEngine.playBgMusic();

    const nextPhase: ScenePhase = pages.envelope ? 'envelope' : 'story';
    const t = window.setTimeout(() => {
      setPhase(nextPhase);
      setIsLeavingWelcome(false);
    }, 680);
    timersRef.current.push(t);
  };

  const handleEnvelopeOpen = () => {
    if (envelopeStage !== 'idle') return;
    setHasInteracted(true);
    clearSequenceTimers();

    setEnvelopeStage('seal-burst');
    soundEngine.playSlot('envelopeOpen', config.sounds);

    timersRef.current.push(
      window.setTimeout(() => setEnvelopeStage('flap-open'), 700),
      window.setTimeout(() => {
        setEnvelopeStage('teddy-emerge');
        soundEngine.playSlot('teddyReveal', config.sounds);
      }, 1500),
      window.setTimeout(() => setEnvelopeStage('heart-rise'), 2200),
      window.setTimeout(() => setEnvelopeStage('celebrate'), 2800),
      window.setTimeout(() => setEnvelopeStage('ready'), 3600),
      window.setTimeout(() => setPhase('story'), 5600)
    );
  };

  const handleGiftOpen = () => {
    if (giftStage !== 'idle') return;
    setHasInteracted(true);
    clearSequenceTimers();

    setGiftStage('untie-ribbon');
    soundEngine.playSlot('giftOpen', config.sounds);

    timersRef.current.push(
      window.setTimeout(() => setGiftStage('lid-open'), 700),
      window.setTimeout(() => {
        setGiftStage('keepsake-rise');
        soundEngine.playSlot('teddyReveal', config.sounds);
      }, 1500),
      window.setTimeout(() => setGiftStage('celebrate'), 2400),
      window.setTimeout(() => setGiftStage('ready'), 3200),
      window.setTimeout(() => setPhase('story'), 5100)
    );
  };

  const handleLanternLight = () => {
    if (lanternStage !== 'idle') return;
    setHasInteracted(true);
    clearSequenceTimers();

    setLanternStage('lighting');
    soundEngine.playSlot('lanternLight', config.sounds);

    timersRef.current.push(
      window.setTimeout(() => setLanternStage('rising'), 850),
      window.setTimeout(() => {
        setLanternStage('celebrate');
        soundEngine.playSlot('teddyReveal', config.sounds);
      }, 2100),
      window.setTimeout(() => setLanternStage('ready'), 3100),
      window.setTimeout(() => setPhase('story'), 4900)
    );
  };

  const handleFinalSurprise = () => {
    soundEngine.playSlot('finalSurprise', config.sounds);
    setConfettiActive(true);
    setShowFinalModal(true);
    timersRef.current.push(
      window.setTimeout(() => {
        setConfettiActive(false);
      }, 5500)
    );
  };

  const handleDismissModal = () => {
    setShowFinalModal(false);
  };

  const handleExitWebsite = () => {
    soundEngine.playSlot('keepSmile', config.sounds);
    setShowFinalModal(false);
    setConfettiActive(false);
    clearSequenceTimers();

    timersRef.current.push(
      window.setTimeout(() => {
        soundEngine.stopBgMusic();
        setPhase('exited');
        try {
          window.close();
        } catch {
          // Browsers restrict closing non-script-opened tabs; exited screen stays visible
        }
      }, 420)
    );
  };

  const envelopeStepCaption: Record<EnvelopeStage, string> = {
    idle: recipientName
      ? `Sealed with care for ${recipientName} — tap the wax seal to open`
      : 'Tap the wax seal to open your letter',
    'seal-burst': 'Breaking the seal…',
    'flap-open': 'Opening your letter…',
    'teddy-emerge': 'A warm little hug just for you…',
    'heart-rise': 'Carrying a glowing keepsake…',
    celebrate: 'Made with every fond memory…',
    ready: 'Turning to your story…',
  };

  const giftStepCaption: Record<GiftBoxStage, string> = {
    idle: recipientName
      ? `Wrapped with warmth for ${recipientName} — tap the gift to unwrap`
      : 'Tap the gift box to unwrap your surprise',
    'untie-ribbon': 'Untying the satin bow…',
    'lid-open': 'Lifting the lid…',
    'keepsake-rise': 'Rising with a glowing keepsake…',
    celebrate: 'Made just for you…',
    ready: 'Turning to your story…',
  };

  const lanternStepCaption: Record<LanternStage, string> = {
    idle: recipientName
      ? `Wish lanterns ready for ${recipientName} — tap to light & release`
      : 'Tap the sky lanterns to light your wishes',
    lighting: 'Lighting the warm lanterns…',
    rising: 'Sending wishes into the night sky…',
    celebrate: 'Rising brightly with gratitude…',
    ready: 'Turning to your story…',
  };

  const hasVoiceCard = Boolean(pages.voiceNote && config.sounds.voiceNote);
  const hasScratchCard = Boolean(pages.scratchCard && config.scratchNote?.secretText?.trim());
  const isBentoDesign = surface.designId === 'minimal-bento';
  const isEditorialDesign = surface.designId === 'editorial-magazine';
  const isScrapbookDesign = surface.designId === 'scrapbook-polaroid';

  const renderPersonalMessageCard = (compact = false) => (
    <ParallaxCard
      tiltMax={2.8}
      shiftMax={5}
      glareOpacity={surface.isLightPaper ? 0.02 : 0.07}
      className={`relative ${surface.radiusClass} ${
        compact ? 'p-6 sm:p-8 h-full flex flex-col justify-center' : 'p-7 sm:p-12'
      } border text-center overflow-hidden`}
      style={{
        backgroundColor: surface.cardBg,
        borderColor: surface.cardBorder,
        boxShadow: surface.cardShadow,
        borderStyle: isScrapbookDesign ? 'dashed' : 'solid',
        backgroundImage: isScrapbookDesign
          ? 'repeating-linear-gradient(transparent, transparent 31px, rgba(139, 108, 86, 0.14) 32px)'
          : undefined,
      }}
    >
      {isScrapbookDesign && (
        <span
          aria-hidden="true"
          className="absolute -top-2 left-1/2 -translate-x-1/2 w-20 h-5 rotate-[-1.5deg] opacity-75"
          style={{ backgroundColor: 'rgba(217, 179, 130, 0.55)' }}
        />
      )}

      <div className="flex justify-center mb-5">
        <motion.div
          animate={{ scale: [1, 1.12, 1] }}
          transition={{
            repeat: Infinity,
            duration: 2.6,
            ease: 'easeInOut',
          }}
          className="w-11 h-11 rounded-2xl flex items-center justify-center border"
          style={{
            borderColor: surface.cardBorder,
            backgroundColor: surface.subtleSurface,
          }}
        >
          <Heart
            className="w-5 h-5"
            style={{ color: surface.textAccent, fill: surface.textAccent }}
            aria-hidden="true"
          />
        </motion.div>
      </div>

      <h2
        className="font-semibold tracking-tight text-balance mb-5"
        style={{
          fontFamily: font.displayFont,
          fontSize: compact ? 'clamp(1.45rem, 2.8vw, 2rem)' : textSize.sectionHeading,
          color: surface.textPrimary,
        }}
      >
        {config.messageHeading}
      </h2>

      <div
        className="space-y-4 leading-relaxed max-w-xl mx-auto"
        style={{
          fontFamily: font.bodyFont,
          fontSize: textSize.bodyText,
          color: surface.textSecondary,
        }}
      >
        {config.specialMessage
          .split('\n')
          .filter((p) => p.trim().length > 0)
          .map((paragraph, idx) => (
            <motion.p
              key={idx}
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: 0.12 * idx }}
            >
              {paragraph}
            </motion.p>
          ))}
      </div>
    </ParallaxCard>
  );

  const rootStyle =
    phase === 'story'
      ? {
          background: surface.pageBg,
          backgroundSize: isScrapbookDesign ? '22px 22px, auto' : undefined,
          color: surface.textPrimary,
          fontFamily: font.bodyFont,
        }
      : {
          background: theme.bgGradient,
          color: theme.textPrimary,
          fontFamily: font.bodyFont,
        };

  return (
    <div
      className="relative min-h-screen w-full overflow-x-hidden transition-colors duration-700"
      style={rootStyle}
    >
      <SoundControlBar
        theme={theme}
        surface={surface}
        useLightSurface={phase === 'story' && isStoryLightPaper}
        hasInteracted={
          (hasInteracted || phase === 'story') && phase !== 'exited' && phase !== 'lock'
        }
      />
      <HeartConfettiCanvas active={confettiActive} theme={theme} />

      {/* REALISTIC PAGE-TURN SCENE CHOREOGRAPHY */}
      <AnimatePresence mode="wait">
        {phase === 'lock' && config.secretLock?.enabled && (
          <PageTurnTransition key="scene-lock">
            <SecretUnlockScreen
              recipientName={recipientName}
              lockConfig={config.secretLock}
              theme={theme}
              font={font}
              textSize={textSize}
              onUnlock={handleUnlock}
            />
          </PageTurnTransition>
        )}

        {/* SCENE 1: CINEMATIC WELCOME SCREEN */}
        {phase === 'welcome' && pages.welcome && (
          <PageTurnTransition key="scene-welcome">
            <motion.main
              initial={{ opacity: 0 }}
              animate={{ opacity: isLeavingWelcome ? 0 : 1 }}
              transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              className="relative min-h-screen w-full flex flex-col items-center justify-between px-6 py-10 sm:py-14 overflow-hidden"
            >
              <WelcomeHeartCanvas theme={theme} isTransitioningOut={isLeavingWelcome} />

              {/* Top greeting */}
              <div className="relative z-10 text-center pt-2">
                {recipientName && (
                  <p
                    className="text-sm sm:text-base tracking-wide opacity-90"
                    style={{ color: theme.textAccent, fontFamily: font.bodyFont }}
                  >
                    For {recipientName} · {occasionLabel}
                  </p>
                )}
              </div>

              {/* Bottom-center clean semantic overlay leaving 3D focal object unobstructed */}
              <div className="relative z-10 max-w-2xl w-full mx-auto text-center pb-4 sm:pb-8 mt-auto pt-56 sm:pt-64">
                <motion.h1
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.8, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
                  className="font-semibold tracking-tight text-balance mb-3 drop-shadow-md"
                  style={{
                    fontFamily: font.displayFont,
                    fontSize: textSize.heroHeading,
                    color: theme.textPrimary,
                  }}
                >
                  {config.welcomeHeading}
                </motion.h1>

                <motion.p
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.8, delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
                  className="mb-8 opacity-90 max-w-lg mx-auto"
                  style={{
                    fontFamily: font.bodyFont,
                    fontSize: textSize.bodyText,
                    color: theme.textSecondary,
                  }}
                >
                  {config.welcomeSubtitle}
                </motion.p>

                <motion.button
                  type="button"
                  onClick={handleEnterSurprise}
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.96 }}
                  className="inline-flex items-center justify-center gap-2.5 px-7 py-4 rounded-2xl font-medium text-base sm:text-lg transition-shadow focus-visible:outline-2 focus-visible:outline-white cursor-pointer"
                  style={{
                    background: theme.buttonBg,
                    color: theme.buttonText,
                    boxShadow: theme.buttonGlow,
                  }}
                >
                  <Sparkles className="w-5 h-5" aria-hidden="true" />
                  <span>{config.enterButtonText}</span>
                </motion.button>
              </div>
            </motion.main>
          </PageTurnTransition>
        )}

        {/* SCENE 2: INTERACTIVE SURPRISE REVEAL (4 DISTINCT EXPERIENCES) */}
        {phase === 'envelope' && pages.envelope && (
          <PageTurnTransition key="scene-envelope">
            {revealStyle === 'balloon-pop' ? (
              <BalloonPopScene
                recipientName={recipientName}
                relation={config.recipientRelation || 'special'}
                sounds={config.sounds}
                theme={theme}
                font={font}
                onComplete={() => setPhase('story')}
              />
            ) : (
              <section
                className="relative w-full h-screen overflow-hidden flex flex-col justify-between"
                aria-label={
                  revealStyle === 'gift-box'
                    ? 'Interactive 3D gift box'
                    : revealStyle === 'sky-lanterns'
                      ? 'Interactive 3D sky lanterns'
                      : 'Interactive 3D love envelope'
                }
              >
                <div className="absolute inset-0">
                  {revealStyle === 'gift-box' ? (
                    <GiftBoxScene
                      theme={theme}
                      stage={giftStage}
                      onGiftClick={handleGiftOpen}
                    />
                  ) : revealStyle === 'sky-lanterns' ? (
                    <SkyLanternScene
                      theme={theme}
                      stage={lanternStage}
                      onLanternClick={handleLanternLight}
                    />
                  ) : (
                    <EnvelopeTeddyScene
                      theme={theme}
                      stage={envelopeStage}
                      onEnvelopeClick={handleEnvelopeOpen}
                    />
                  )}
                </div>

                {/* Minimal Top Title */}
                <div className="relative z-10 text-center pt-7 sm:pt-10 px-6 pointer-events-none">
                  <p
                    className="text-sm sm:text-base font-medium tracking-wide"
                    style={{ color: theme.textAccent, fontFamily: font.bodyFont }}
                  >
                    {revealStyle === 'gift-box'
                      ? giftStepCaption[giftStage]
                      : revealStyle === 'sky-lanterns'
                        ? lanternStepCaption[lanternStage]
                        : envelopeStepCaption[envelopeStage]}
                  </p>
                </div>

                {/* Bottom Unified Compact Action Dock (zero backdrop-filter over WebGL) */}
                <div className="relative z-10 pb-8 px-6 flex justify-center">
                  {(revealStyle === 'gift-box'
                    ? giftStage
                    : revealStyle === 'sky-lanterns'
                      ? lanternStage
                      : envelopeStage) === 'idle' ? (
                    <button
                      type="button"
                      onClick={
                        revealStyle === 'gift-box'
                          ? handleGiftOpen
                          : revealStyle === 'sky-lanterns'
                            ? handleLanternLight
                            : handleEnvelopeOpen
                      }
                      className="px-7 py-3.5 rounded-2xl font-medium text-sm sm:text-base inline-flex items-center gap-2 transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-white cursor-pointer"
                      style={{
                        background: theme.buttonBg,
                        color: theme.buttonText,
                        boxShadow: theme.buttonGlow,
                      }}
                    >
                      {revealStyle === 'sky-lanterns' && (
                        <Flame className="w-4 h-4" aria-hidden="true" />
                      )}
                      <span>
                        {revealStyle === 'gift-box'
                          ? 'Unwrap Gift Box ♡'
                          : revealStyle === 'sky-lanterns'
                            ? 'Light & Release Lanterns ✨'
                            : 'Open Envelope ♡'}
                      </span>
                    </button>
                  ) : (revealStyle === 'gift-box'
                      ? giftStage
                      : revealStyle === 'sky-lanterns'
                        ? lanternStage
                        : envelopeStage) === 'ready' ? (
                    <button
                      type="button"
                      onClick={() => {
                        clearSequenceTimers();
                        setPhase('story');
                      }}
                      className="px-7 py-3.5 rounded-2xl font-medium text-sm sm:text-base transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-white cursor-pointer"
                      style={{
                        background: theme.cardBg,
                        border: `1px solid ${theme.cardBorder}`,
                        color: theme.textPrimary,
                      }}
                    >
                      Turn to Our Story
                    </button>
                  ) : null}
                </div>
              </section>
            )}
          </PageTurnTransition>
        )}

        {/* SCENES 3+: STORY REVEAL JOURNEY (4 DISTINCT PAGE DESIGNS) */}
        {phase === 'story' && (
          <PageTurnTransition key="scene-story">
            <main className="relative min-h-screen w-full pb-24">
              {!surface.isLightPaper && !isBentoDesign && (
                <RomanticBackdropCanvas theme={theme} />
              )}

              <div className="relative z-10 pt-8 sm:pt-14">
                {/* Editorial Monograph Masthead (for Editorial Paper & Scrapbook Designs) */}
                {(isEditorialDesign || isScrapbookDesign) && (
                  <header className="max-w-4xl mx-auto px-4 sm:px-6 pt-4 pb-6 text-center">
                    <div
                      className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-xs tracking-wide mb-3"
                      style={{ color: surface.textAccent, fontFamily: font.bodyFont }}
                    >
                      <span>{recipientName ? `Dedicated to ${recipientName}` : 'Special Keepsake'}</span>
                      <span aria-hidden="true">·</span>
                      <span>{occasionLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{config.startDate}</span>
                    </div>
                    <h1
                      className="font-semibold tracking-tight text-balance mb-5"
                      style={{
                        fontFamily: font.displayFont,
                        fontSize: textSize.heroHeading,
                        color: surface.textPrimary,
                      }}
                    >
                      {surprise.title || config.welcomeHeading}
                    </h1>
                    <div
                      className="h-px max-w-sm mx-auto"
                      style={{ backgroundColor: surface.dividerColor }}
                    />
                  </header>
                )}

                {isBentoDesign ? (
                  /* ARCHITECTURAL BENTO DESIGN LAYOUT */
                  <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-4 space-y-6">
                    <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 border-b" style={{ borderColor: surface.dividerColor }}>
                      <h1
                        className="text-2xl sm:text-3xl font-semibold tracking-tight"
                        style={{ fontFamily: font.displayFont, color: surface.textPrimary }}
                      >
                        {surprise.title || (recipientName ? `For ${recipientName}` : config.welcomeHeading)}
                      </h1>
                      <span
                        className="text-xs sm:text-sm"
                        style={{ color: surface.textAccent, fontFamily: font.bodyFont }}
                      >
                        {recipientName ? `${recipientName} · ` : ''}
                        {occasionLabel}
                      </span>
                    </div>

                    {pages.counter && (
                      <div
                        className="rounded-2xl border p-6 sm:p-8"
                        style={{
                          backgroundColor: surface.cardBg,
                          borderColor: surface.cardBorder,
                          boxShadow: surface.cardShadow,
                        }}
                      >
                        <ElapsedStoryCounter
                          startDate={config.startDate}
                          startTime={config.startTime}
                          heading={config.timerHeading}
                          subtitle={config.timerSubtitle}
                          surface={surface}
                          font={font}
                          textSize={textSize}
                          compact
                        />
                      </div>
                    )}

                    {(pages.message || hasScratchCard || hasVoiceCard) && (
                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                        {pages.message && (
                          <div
                            className={
                              hasScratchCard || hasVoiceCard
                                ? 'lg:col-span-7'
                                : 'lg:col-span-12'
                            }
                          >
                            {renderPersonalMessageCard(true)}
                          </div>
                        )}

                        {(hasScratchCard || hasVoiceCard) && (
                          <div
                            className={`${
                              pages.message ? 'lg:col-span-5' : 'lg:col-span-12'
                            } flex flex-col gap-6`}
                          >
                            {hasScratchCard && (
                              <ScratchRevealCard
                                scratchNote={config.scratchNote}
                                sounds={config.sounds}
                                surface={surface}
                                font={font}
                                textSize={textSize}
                                compact
                              />
                            )}
                            {hasVoiceCard && (
                              <VoiceCassettePlayer
                                voiceUrl={config.sounds.voiceNote}
                                label={config.sounds.voiceNoteLabel}
                                recipientName={recipientName}
                                theme={theme}
                                surface={surface}
                                font={font}
                                textSize={textSize}
                                compact
                              />
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ) : (
                  /* FLOW LAYOUTS FOR VELVET GLOW, EDITORIAL MONOGRAPH & SCRAPBOOK */
                  <>
                    {pages.counter && (
                      <ElapsedStoryCounter
                        startDate={config.startDate}
                        startTime={config.startTime}
                        heading={config.timerHeading}
                        subtitle={config.timerSubtitle}
                        surface={surface}
                        font={font}
                        textSize={textSize}
                      />
                    )}

                    {pages.message && (
                      <motion.section
                        initial={{ opacity: 0, y: 28 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, amount: 0.2 }}
                        transition={{ duration: 0.85, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
                        className="w-full max-w-3xl mx-auto px-4 sm:px-6 py-10"
                        aria-label="Personal message"
                      >
                        {renderPersonalMessageCard(false)}
                      </motion.section>
                    )}

                    {pages.scratchCard && (
                      <ScratchRevealCard
                        scratchNote={config.scratchNote}
                        sounds={config.sounds}
                        surface={surface}
                        font={font}
                        textSize={textSize}
                      />
                    )}

                    {pages.voiceNote && (
                      <VoiceCassettePlayer
                        voiceUrl={config.sounds.voiceNote}
                        label={config.sounds.voiceNoteLabel}
                        recipientName={recipientName}
                        theme={theme}
                        surface={surface}
                        font={font}
                        textSize={textSize}
                      />
                    )}
                  </>
                )}

                {/* OPEN-WHEN CAPSULES & VOUCHERS */}
                {pages.capsules && (
                  <OpenWhenCapsules
                    capsules={config.capsules || []}
                    sounds={config.sounds}
                    surface={surface}
                    font={font}
                    textSize={textSize}
                  />
                )}

                {/* MILESTONE TIMELINE */}
                {pages.timeline && (
                  <MilestoneTimeline
                    milestones={config.milestones || []}
                    surface={surface}
                    font={font}
                    textSize={textSize}
                  />
                )}

                {/* PHOTO MEMORIES (POLAROID STACK OR CAROUSEL) */}
                {pages.photos &&
                  (config.galleryStyle === 'polaroid-stack' ? (
                    <PolaroidStackGallery
                      photos={photos}
                      sounds={config.sounds}
                      theme={theme}
                      surface={surface}
                      font={font}
                      textSize={textSize}
                    />
                  ) : (
                    <PhotoMemoriesCarousel
                      photos={photos}
                      sounds={config.sounds}
                      theme={theme}
                      surface={surface}
                      font={font}
                      textSize={textSize}
                    />
                  ))}

                {/* FINAL SURPRISE */}
                {pages.finalSurprise && (
                  <motion.section
                    initial={{ opacity: 0, y: 24 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                    className="w-full max-w-2xl mx-auto px-4 sm:px-6 pt-8 pb-12 text-center"
                    aria-label="Final surprise"
                  >
                    <motion.button
                      type="button"
                      onClick={handleFinalSurprise}
                      whileHover={{ scale: 1.04 }}
                      whileTap={{ scale: 0.96 }}
                      className="inline-flex items-center justify-center gap-2.5 px-8 py-4 rounded-2xl font-medium text-base sm:text-lg transition-shadow focus-visible:outline-2 focus-visible:outline-white cursor-pointer"
                      style={{
                        background: theme.buttonBg,
                        color: theme.buttonText,
                        boxShadow: theme.buttonGlow,
                      }}
                    >
                      <Heart className="w-5 h-5 fill-current" aria-hidden="true" />
                      <span>{config.finalButtonText}</span>
                    </motion.button>
                  </motion.section>
                )}

                {!pages.counter &&
                  !pages.message &&
                  !pages.timeline &&
                  !hasScratchCard &&
                  !pages.capsules &&
                  !hasVoiceCard &&
                  !pages.photos &&
                  !pages.finalSurprise && (
                    <div className="min-h-[70vh] flex items-center justify-center px-6">
                      <ParallaxCard
                        tiltMax={2.8}
                        shiftMax={4}
                        glareOpacity={0.06}
                        className={`relative max-w-md w-full ${surface.radiusClass} p-8 border text-center overflow-hidden`}
                        style={{
                          backgroundColor: surface.cardBg,
                          borderColor: surface.cardBorder,
                          boxShadow: surface.cardShadow,
                        }}
                      >
                        <Heart
                          className="w-8 h-8 mx-auto mb-4"
                          style={{ color: surface.textAccent, fill: surface.textAccent }}
                          aria-hidden="true"
                        />
                        <h2
                          className="text-2xl font-semibold mb-2"
                          style={{ fontFamily: font.displayFont, color: surface.textPrimary }}
                        >
                          {config.welcomeHeading}
                        </h2>
                        <p
                          className="text-sm opacity-90"
                          style={{ fontFamily: font.bodyFont, color: surface.textSecondary }}
                        >
                          {recipientName
                            ? `A quiet keepsake made for ${recipientName}.`
                            : config.welcomeSubtitle}
                        </p>
                      </ParallaxCard>
                    </div>
                  )}
              </div>
            </main>
          </PageTurnTransition>
        )}

        {/* EXITED / GOODBYE SCREEN */}
        {phase === 'exited' && (
          <PageTurnTransition key="scene-exited">
            <main className="min-h-screen w-full flex items-center justify-center px-6 py-12 text-center">
              <ParallaxCard
                tiltMax={3}
                shiftMax={4}
                glareOpacity={0.07}
                className="relative max-w-md w-full rounded-3xl p-8 sm:p-10 border overflow-hidden"
                style={{
                  backgroundColor: theme.cardBg,
                  borderColor: theme.cardBorder,
                  boxShadow: theme.cardGlow,
                }}
              >
                <Heart
                  className="w-8 h-8 mx-auto mb-4"
                  style={{ color: theme.textAccent, fill: theme.textAccent }}
                  aria-hidden="true"
                />
                <h2
                  className="text-2xl sm:text-3xl font-semibold mb-3 text-balance"
                  style={{ fontFamily: font.displayFont, color: theme.textPrimary }}
                >
                  Keep Smiling ♡
                </h2>
                <p
                  className="text-sm sm:text-base leading-relaxed opacity-90"
                  style={{ fontFamily: font.bodyFont, color: theme.textSecondary }}
                >
                  You have exited this surprise. You may safely close this browser tab whenever you are ready.
                </p>
              </ParallaxCard>
            </main>
          </PageTurnTransition>
        )}
      </AnimatePresence>

      {/* FINAL NOTE POPUP MODAL */}
      <AnimatePresence>
        {showFinalModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/75 backdrop-blur-sm"
            onClick={handleDismissModal}
            role="dialog"
            aria-modal="true"
            aria-label="Final surprise note"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.92, y: 16 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="relative max-w-lg w-full rounded-3xl p-8 sm:p-10 border text-center shadow-2xl"
              style={{
                background: theme.bgGradient,
                borderColor: theme.cardBorder,
                boxShadow: theme.cardGlow,
              }}
            >
              <button
                type="button"
                onClick={handleDismissModal}
                className="absolute top-4 right-4 p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
                aria-label="Close final note"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>

              <div
                className="w-14 h-14 mx-auto mb-5 rounded-2xl flex items-center justify-center border"
                style={{
                  borderColor: theme.cardBorder,
                  backgroundColor: 'rgba(255,255,255,0.08)',
                }}
              >
                <Heart
                  className="w-7 h-7"
                  style={{ color: theme.textAccent, fill: theme.textAccent }}
                  aria-hidden="true"
                />
              </div>

              <h3
                className="text-2xl sm:text-3xl font-semibold mb-4 text-balance"
                style={{ fontFamily: font.displayFont, color: theme.textPrimary }}
              >
                For Always ♡
              </h3>

              <p
                className="leading-relaxed mb-8 whitespace-pre-line"
                style={{
                  fontFamily: font.bodyFont,
                  fontSize: textSize.bodyText,
                  color: theme.textSecondary,
                }}
              >
                {config.finalNote}
              </p>

              <button
                type="button"
                onClick={handleExitWebsite}
                className="w-full sm:w-auto px-7 py-3.5 rounded-2xl font-medium text-sm sm:text-base transition-transform active:scale-95 cursor-pointer"
                style={{
                  background: theme.buttonBg,
                  color: theme.buttonText,
                  boxShadow: theme.buttonGlow,
                }}
              >
                Keep This Close ♡
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
