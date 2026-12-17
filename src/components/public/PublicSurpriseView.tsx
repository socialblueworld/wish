import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion, useScroll, useSpring } from 'motion/react';
import {
  BookOpen,
  Cake,
  ChevronLeft,
  ChevronRight,
  Crown,
  Disc3,
  Flame,
  Gift,
  Grid,
  Heart,
  Mail,
  Maximize2,
  ScrollText,
  Sparkles,
  Star,
  Sun,
  X,
} from 'lucide-react';
import {
  DEFAULT_SURPRISE_CONFIG,
  FONTS,
  OCCASION_TEMPLATES,
  TEXT_SIZES,
  resolvePageAnimation,
  resolveSectionOrder,
  resolveSurfaceTokens,
  resolveThemePalette,
  resolveWelcomeVisual,
} from '../../constants/themes';
import type {
  StorySectionKey,
  Surprise,
  SurpriseConfig,
  SurprisePageToggles,
} from '../../types/surprise';
import { soundEngine } from '../../utils/soundEngine';
import { BirthdayCakeScene, type CakeStage } from '../three/BirthdayCakeScene';
import { EnvelopeTeddyScene, type EnvelopeStage } from '../three/EnvelopeTeddyScene';
import {
  FriendshipVaultScene,
  type FriendshipVaultStage,
} from '../three/FriendshipVaultScene';
import { GiftBoxScene, type GiftBoxStage } from '../three/GiftBoxScene';
import { RomanticBackdropCanvas } from '../three/RomanticBackdropCanvas';
import { SkyLanternScene, type LanternStage } from '../three/SkyLanternScene';
import { WelcomeHeartCanvas } from '../three/WelcomeHeartCanvas';
import { AmbientEffectsCanvas } from './AmbientEffectsCanvas';
import { BalloonPopScene } from './BalloonPopScene';
import { ConstellationScene } from './ConstellationScene';
import { ElapsedStoryCounter } from './ElapsedStoryCounter';
import { HeartConfettiCanvas } from './HeartConfettiCanvas';
import { MilestoneTimeline } from './MilestoneTimeline';
import { OpenWhenCapsules } from './OpenWhenCapsules';
import { PageTurnTransition, SectionMotionStage } from './PageTurnTransition';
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
  const relation = config.recipientRelation || 'special';
  const welcomeVisual = resolveWelcomeVisual(config);
  const resolvedPageAnimation = resolvePageAnimation(config);
  const occasionLabel = OCCASION_TEMPLATES[config.occasion]?.name || 'Keepsake';
  const isStoryLightPaper = phaseAwareIsLight();

  const renderRelationIcon = (className: string, fillAccent = true) => {
    const style = fillAccent
      ? { color: surface.textAccent, fill: surface.textAccent }
      : { color: surface.textAccent };
    if (relation === 'friend') {
      return <Crown className={className} style={style} aria-hidden="true" />;
    }
    if (relation === 'brother' || relation === 'sibling') {
      return <Star className={className} style={style} aria-hidden="true" />;
    }
    if (relation === 'father' || relation === 'parents') {
      return <Sun className={className} style={{ color: surface.textAccent }} aria-hidden="true" />;
    }
    return <Heart className={className} style={style} aria-hidden="true" />;
  };

  const renderWelcomeCoverIcon = (className: string) => {
    const style = { color: surface.textAccent };
    switch (welcomeVisual) {
      case 'cake':
        return <Cake className={className} style={style} aria-hidden="true" />;
      case 'gift-box':
        return <Gift className={className} style={style} aria-hidden="true" />;
      case 'lantern':
        return <Flame className={className} style={style} aria-hidden="true" />;
      case 'envelope':
        return <Mail className={className} style={style} aria-hidden="true" />;
      case 'bestie-vinyl':
        return <Disc3 className={className} style={style} aria-hidden="true" />;
      case 'star-trophy':
        return (
          <Star
            className={className}
            style={{ color: surface.textAccent, fill: surface.textAccent }}
            aria-hidden="true"
          />
        );
      case 'heart':
      default:
        return (
          <Heart
            className={className}
            style={{ color: surface.textAccent, fill: surface.textAccent }}
            aria-hidden="true"
          />
        );
    }
  };

  const [phase, setPhase] = useState<ScenePhase>(() => getInitialPhase(config, pages));
  const [isLeavingWelcome, setIsLeavingWelcome] = useState(false);
  const [envelopeStage, setEnvelopeStage] = useState<EnvelopeStage>('idle');
  const [giftStage, setGiftStage] = useState<GiftBoxStage>('idle');
  const [lanternStage, setLanternStage] = useState<LanternStage>('idle');
  const [cakeStage, setCakeStage] = useState<CakeStage>('idle');
  const [vaultStage, setVaultStage] = useState<FriendshipVaultStage>('idle');
  const [hasInteracted, setHasInteracted] = useState(false);
  const [showFinalModal, setShowFinalModal] = useState(false);
  const [confettiActive, setConfettiActive] = useState(false);
  const [editorialSpreadIndex, setEditorialSpreadIndex] = useState(0);
  const [editorialFullView, setEditorialFullView] = useState(false);
  const [bentoFocusKey, setBentoFocusKey] = useState<StorySectionKey | null>(null);
  const [bentoFullView, setBentoFullView] = useState(false);
  const [mixtapeTrackIndex, setMixtapeTrackIndex] = useState(0);
  const [mixtapeFullView, setMixtapeFullView] = useState(false);

  const { scrollYProgress } = useScroll();
  const smoothScrollProgress = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 28,
    restDelta: 0.001,
  });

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

  const handleCakeBlow = () => {
    if (cakeStage !== 'idle') return;
    setHasInteracted(true);
    clearSequenceTimers();

    setCakeStage('wishing');
    soundEngine.playSlot('candleBlow', config.sounds);

    timersRef.current.push(
      window.setTimeout(() => setCakeStage('blowing'), 650),
      window.setTimeout(() => {
        setCakeStage('celebrate');
        setConfettiActive(true);
        soundEngine.playSlot('teddyReveal', config.sounds);
      }, 1750),
      window.setTimeout(() => setCakeStage('ready'), 2850),
      window.setTimeout(() => {
        setConfettiActive(false);
        setPhase('story');
      }, 4800)
    );
  };

  const handleVaultLaunch = () => {
    if (vaultStage !== 'idle') return;
    setHasInteracted(true);
    clearSequenceTimers();

    setVaultStage('charge');
    soundEngine.playSlot('giftOpen', config.sounds);

    timersRef.current.push(
      window.setTimeout(() => {
        setVaultStage('burst');
        setConfettiActive(true);
        soundEngine.playSlot('friendFireworks', config.sounds);
      }, 650),
      window.setTimeout(() => {
        setVaultStage('celebrate');
        soundEngine.playSlot('teddyReveal', config.sounds);
      }, 1900),
      window.setTimeout(() => setVaultStage('ready'), 3100),
      window.setTimeout(() => {
        setConfettiActive(false);
        setPhase('story');
      }, 5000)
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

  const cakeStepCaption: Record<CakeStage, string> = {
    idle: recipientName
      ? `Make a silent wish for ${recipientName} — tap the cake to blow candles`
      : 'Make a wish & tap the cake to blow out the candles',
    wishing: 'Holding a quiet wish…',
    blowing: 'Blowing out the candles…',
    celebrate: 'Happy celebration! Wishing you endless joy…',
    ready: 'Turning to your story…',
  };

  const vaultStepCaption: Record<FriendshipVaultStage, string> = {
    idle: recipientName
      ? `Bhaichara Vault ready for ${recipientName} — tap for the 3D Fist-Bump & Crown`
      : 'Tap the 3D Vault for the Bhaichara Fist-Bump & Fireworks',
    charge: 'Charging the Bhaichara Fist-Bump…',
    burst: 'BHAICHARA ON TOP! 🤜🤛👑 Launching fireworks…',
    celebrate: 'Royal Crown unlocked — Real ones stay on top forever!',
    ready: 'Turning to our Mixtape story…',
  };

  const hasVoiceCard = Boolean(pages.voiceNote && config.sounds.voiceNote);
  const hasScratchCard = Boolean(pages.scratchCard && config.scratchNote?.secretText?.trim());
  const isBentoDesign = surface.designId === 'minimal-bento';
  const isEditorialDesign = surface.designId === 'editorial-magazine';
  const isScrapbookDesign = surface.designId === 'scrapbook-polaroid';
  const isMixtapeDesign = surface.designId === 'retro-mixtape';
  const bentoGridBg =
    'linear-gradient(to right, rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.035) 1px, transparent 1px)';

  const primaryCtaStyle = surface.isLightPaper
    ? {
        background: surface.textPrimary,
        color: '#FAF6F0',
        boxShadow: surface.cardShadow,
      }
    : {
        background: theme.buttonBg,
        color: theme.buttonText,
        boxShadow: theme.buttonGlow,
      };

  const renderPersonalMessageCard = (compact = false) => {
    const paragraphs = config.specialMessage
      .split('\n')
      .filter((p) => p.trim().length > 0);
    const alignLeft = isEditorialDesign || isScrapbookDesign;

    return (
      <ParallaxCard
        tiltMax={isEditorialDesign ? 1.4 : 2.8}
        shiftMax={4}
        glareOpacity={surface.isLightPaper ? 0.02 : 0.07}
        className={`relative ${surface.radiusClass} ${
          compact ? 'p-6 sm:p-8 h-full flex flex-col justify-center' : 'p-7 sm:p-11'
        } border ${alignLeft ? 'text-left' : 'text-center'} overflow-hidden`}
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
          <>
            <span
              aria-hidden="true"
              className="absolute -top-2 left-1/2 -translate-x-1/2 w-24 h-5 rotate-[-1.5deg] opacity-80"
              style={{ backgroundColor: 'rgba(217, 179, 130, 0.58)' }}
            />
            <span
              aria-hidden="true"
              className="hidden sm:block absolute top-0 bottom-0 left-9 w-px opacity-45"
              style={{ backgroundColor: surface.textAccent }}
            />
          </>
        )}

        <div className={isScrapbookDesign ? 'sm:pl-6' : ''}>
          {isEditorialDesign ? (
            <div
              className="flex items-center justify-between gap-3 pb-4 mb-5 border-b"
              style={{ borderColor: surface.dividerColor }}
            >
              <span
                className="text-xs tracking-widest uppercase font-medium"
                style={{ color: surface.textAccent, fontFamily: font.bodyFont }}
              >
                02 · Personal Letter
              </span>
              {renderRelationIcon('w-4 h-4 shrink-0')}
            </div>
          ) : (
            <div className={`flex ${alignLeft ? 'justify-start' : 'justify-center'} mb-5`}>
              <motion.div
                animate={{ scale: [1, 1.1, 1] }}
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
                {renderRelationIcon('w-5 h-5')}
              </motion.div>
            </div>
          )}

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
            className={`space-y-4 leading-relaxed ${alignLeft ? 'max-w-none' : 'max-w-xl mx-auto'}`}
            style={{
              fontFamily: font.bodyFont,
              fontSize: textSize.bodyText,
              color: surface.textSecondary,
            }}
          >
            {paragraphs.map((paragraph, idx) => (
              <motion.p
                key={idx}
                initial={{ opacity: 0, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6, delay: 0.12 * idx }}
                className={
                  isEditorialDesign && idx === 0
                    ? 'first-letter:text-5xl first-letter:font-semibold first-letter:float-left first-letter:mr-3 first-letter:leading-[0.88]'
                    : undefined
                }
                style={
                  isEditorialDesign && idx === 0
                    ? { fontFamily: font.bodyFont }
                    : undefined
                }
              >
                {paragraph}
              </motion.p>
            ))}
          </div>
        </div>
      </ParallaxCard>
    );
  };

  const usesSurfaceBackdrop = phase !== 'envelope';
  const rootStyle = usesSurfaceBackdrop
    ? {
        background: isBentoDesign
          ? `${bentoGridBg}, ${surface.pageBg}`
          : surface.pageBg,
        backgroundSize: isScrapbookDesign
          ? '22px 22px, auto'
          : isBentoDesign
            ? '48px 48px, 48px 48px, auto'
            : undefined,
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
        useLightSurface={phase !== 'envelope' && isStoryLightPaper}
        hasInteracted={
          (hasInteracted || phase === 'story') && phase !== 'exited' && phase !== 'lock'
        }
      />
      {(phase === 'story' ||
        (phase === 'welcome' && (surface.designId !== 'romantic-glass' || isMixtapeDesign)) ||
        (phase === 'envelope' &&
          (revealStyle === 'balloon-pop' || revealStyle === 'star-constellation'))) && (
        <AmbientEffectsCanvas
          effect={config.ambientEffect}
          occasion={config.occasion}
          relation={relation}
          theme={theme}
          surface={surface}
        />
      )}
      {phase === 'story' && (
        <motion.div
          aria-hidden="true"
          className="fixed top-0 left-0 right-0 h-[3px] z-40 origin-left pointer-events-none"
          style={{
            scaleX: smoothScrollProgress,
            backgroundColor: surface.textAccent,
          }}
        />
      )}
      <HeartConfettiCanvas active={confettiActive} theme={theme} />

      {/* REALISTIC PAGE-TURN SCENE CHOREOGRAPHY */}
      <AnimatePresence mode="wait">
        {phase === 'lock' && config.secretLock?.enabled && (
          <PageTurnTransition key="scene-lock" animation={resolvedPageAnimation}>
            <SecretUnlockScreen
              recipientName={recipientName}
              lockConfig={config.secretLock}
              theme={theme}
              surface={surface}
              font={font}
              textSize={textSize}
              onUnlock={handleUnlock}
            />
          </PageTurnTransition>
        )}

        {/* SCENE 1: DISTINCT WELCOME COVER PER PAGE DESIGN */}
        {phase === 'welcome' && pages.welcome && (
          <PageTurnTransition key="scene-welcome" animation={resolvedPageAnimation}>
            {isEditorialDesign ? (
              /* EDITORIAL MONOGRAPH COVER — ARCHIVAL MAGAZINE EDITION */
              <motion.main
                initial={{ opacity: 0 }}
                animate={{ opacity: isLeavingWelcome ? 0 : 1 }}
                transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                className="relative min-h-screen w-full flex items-center justify-center p-4 sm:p-8"
              >
                <div
                  className="w-full max-w-4xl min-h-[84vh] border flex flex-col justify-between p-6 sm:p-12 md:p-16 relative"
                  style={{
                    backgroundColor: surface.cardBg,
                    borderColor: surface.cardBorder,
                    boxShadow: surface.cardShadow,
                  }}
                >
                  {/* Top Editorial Masthead */}
                  <div
                    className="flex flex-wrap items-center justify-between gap-2 pb-5 border-b text-xs tracking-widest uppercase"
                    style={{ borderColor: surface.dividerColor, color: surface.textAccent }}
                  >
                    <span>Keepsake Edition · {occasionLabel}</span>
                    {pages.counter && <span className="tabular-nums">{config.startDate}</span>}
                  </div>

                  {/* Center Editorial Cover Typography */}
                  <div className="my-auto py-12 text-center max-w-2xl mx-auto">
                    {recipientName && (
                      <p
                        className="text-xs sm:text-sm tracking-widest uppercase mb-4"
                        style={{ color: surface.textAccent, fontFamily: font.bodyFont }}
                      >
                        Prepared Exclusively For {recipientName}
                      </p>
                    )}

                    <h1
                      className="font-semibold tracking-tight text-balance mb-6 leading-[1.05]"
                      style={{
                        fontFamily: font.displayFont,
                        fontSize: 'clamp(2.6rem, 6vw, 4.75rem)',
                        color: surface.textPrimary,
                      }}
                    >
                      {config.welcomeHeading}
                    </h1>

                    <div className="flex items-center justify-center gap-4 mb-6">
                      <span
                        className="h-px w-16"
                        style={{ backgroundColor: surface.dividerColor }}
                      />
                      {renderWelcomeCoverIcon('w-5 h-5')}
                      <span
                        className="h-px w-16"
                        style={{ backgroundColor: surface.dividerColor }}
                      />
                    </div>

                    <p
                      className="leading-relaxed max-w-lg mx-auto mb-10"
                      style={{
                        fontFamily: font.bodyFont,
                        fontSize: textSize.bodyText,
                        color: surface.textSecondary,
                      }}
                    >
                      {config.welcomeSubtitle}
                    </p>

                    <motion.button
                      type="button"
                      onClick={handleEnterSurprise}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.97 }}
                      className="inline-flex items-center justify-center gap-2.5 px-8 py-4 rounded-xl font-medium text-sm sm:text-base transition-shadow cursor-pointer"
                      style={primaryCtaStyle}
                    >
                      <Sparkles className="w-4 h-4" aria-hidden="true" />
                      <span>{config.enterButtonText}</span>
                    </motion.button>
                  </div>

                  {/* Bottom Editorial Colophon */}
                  <div
                    className="flex flex-wrap items-center justify-between gap-2 pt-5 border-t text-xs"
                    style={{ borderColor: surface.dividerColor, color: surface.textSecondary }}
                  >
                    <span>{surprise.title || 'Private Monograph'}</span>
                    <span>Tap above to turn the cover page</span>
                  </div>
                </div>
              </motion.main>
            ) : isScrapbookDesign ? (
              /* SCRAPBOOK JOURNAL COVER — HANDMADE TAPED KRAFT BOOKLET */
              <motion.main
                initial={{ opacity: 0 }}
                animate={{ opacity: isLeavingWelcome ? 0 : 1 }}
                transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                className="relative min-h-screen w-full flex items-center justify-center px-5 py-12"
              >
                <div className="relative max-w-2xl w-full">
                  {/* Layered kraft backing card */}
                  <div
                    aria-hidden="true"
                    className="hidden sm:block absolute inset-0 rounded-2xl border rotate-[2.2deg] translate-y-2"
                    style={{
                      backgroundColor: '#EFE4D4',
                      borderColor: surface.cardBorder,
                    }}
                  />

                  <motion.div
                    initial={{ opacity: 0, y: 18, rotate: -1 }}
                    animate={{ opacity: 1, y: 0, rotate: -0.8 }}
                    transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
                    className="relative rounded-2xl border p-8 sm:p-12 text-center"
                    style={{
                      backgroundColor: surface.cardBg,
                      borderColor: surface.cardBorder,
                      borderStyle: 'dashed',
                      boxShadow: surface.cardShadow,
                    }}
                  >
                    {/* Diagonal Washi Tape Strips */}
                    <span
                      aria-hidden="true"
                      className="absolute -top-3 left-8 w-20 h-6 -rotate-6 opacity-85"
                      style={{ backgroundColor: 'rgba(217, 179, 130, 0.65)' }}
                    />
                    <span
                      aria-hidden="true"
                      className="absolute -top-3 right-8 w-20 h-6 rotate-6 opacity-85"
                      style={{ backgroundColor: 'rgba(217, 179, 130, 0.65)' }}
                    />

                    <div className="flex items-center justify-center gap-2.5 mb-3">
                      {renderWelcomeCoverIcon('w-5 h-5')}
                      <p
                        className="text-xs sm:text-sm tracking-wide"
                        style={{ color: surface.textAccent, fontFamily: font.bodyFont }}
                      >
                        {recipientName
                          ? `Handmade Scrapbook for ${recipientName} · ${occasionLabel}`
                          : `Handmade Keepsake · ${occasionLabel}`}
                      </p>
                    </div>

                    <h1
                      className="font-semibold tracking-tight text-balance mb-4"
                      style={{
                        fontFamily: font.displayFont,
                        fontSize: textSize.heroHeading,
                        color: surface.textPrimary,
                      }}
                    >
                      {config.welcomeHeading}
                    </h1>

                    <p
                      className="leading-relaxed max-w-md mx-auto mb-8"
                      style={{
                        fontFamily: font.bodyFont,
                        fontSize: textSize.bodyText,
                        color: surface.textSecondary,
                      }}
                    >
                      {config.welcomeSubtitle}
                    </p>

                    <motion.button
                      type="button"
                      onClick={handleEnterSurprise}
                      whileHover={{ scale: 1.03, rotate: 0.8 }}
                      whileTap={{ scale: 0.96 }}
                      className="inline-flex items-center justify-center gap-2.5 px-7 py-4 rounded-xl font-medium text-base cursor-pointer"
                      style={primaryCtaStyle}
                    >
                      <Sparkles className="w-5 h-5" aria-hidden="true" />
                      <span>{config.enterButtonText}</span>
                    </motion.button>

                    {pages.counter && (
                      <p
                        className="text-xs mt-6 opacity-75 tabular-nums"
                        style={{ color: surface.textSecondary }}
                      >
                        {config.timerMode === 'countdown'
                          ? `Countdown to ${config.startDate}`
                          : `Archived since ${config.startDate}`}
                      </p>
                    )}
                  </motion.div>
                </div>
              </motion.main>
            ) : isBentoDesign ? (
              /* ARCHITECTURAL BENTO COVER — DARK STUDIO SPLIT GRID */
              <motion.main
                initial={{ opacity: 0 }}
                animate={{ opacity: isLeavingWelcome ? 0 : 1 }}
                transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                className="relative min-h-screen w-full flex items-center justify-center px-4 sm:px-8 py-12"
              >
                <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                  <div
                    className="lg:col-span-7 rounded-2xl border p-8 sm:p-11 flex flex-col justify-between text-left"
                    style={{
                      backgroundColor: surface.cardBg,
                      borderColor: surface.cardBorder,
                      boxShadow: surface.cardShadow,
                    }}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs font-mono uppercase tracking-widest mb-8">
                      <span style={{ color: surface.textAccent }}>00 // WELCOME</span>
                      <span style={{ color: surface.textSecondary }}>{occasionLabel}</span>
                    </div>

                    <div>
                      {recipientName && (
                        <p
                          className="text-sm mb-2 font-medium"
                          style={{ color: surface.textAccent }}
                        >
                          Dedicated to {recipientName}
                        </p>
                      )}
                      <h1
                        className="font-semibold tracking-tight text-balance mb-4"
                        style={{
                          fontFamily: font.displayFont,
                          fontSize: textSize.heroHeading,
                          color: surface.textPrimary,
                        }}
                      >
                        {config.welcomeHeading}
                      </h1>
                      <p
                        className="leading-relaxed max-w-lg"
                        style={{
                          fontFamily: font.bodyFont,
                          fontSize: textSize.bodyText,
                          color: surface.textSecondary,
                        }}
                      >
                        {config.welcomeSubtitle}
                      </p>
                    </div>
                  </div>

                  <div className="lg:col-span-5 flex flex-col gap-5">
                    <div
                      className="flex-1 rounded-2xl border p-7 flex flex-col items-center justify-center text-center relative overflow-hidden min-h-[210px]"
                      style={{
                        backgroundColor: surface.cardBg,
                        borderColor: surface.cardBorder,
                      }}
                    >
                      <motion.div
                        animate={{ rotate: 360 }}
                        transition={{ repeat: Infinity, duration: 22, ease: 'linear' }}
                        className="w-28 h-28 rounded-full border border-dashed flex items-center justify-center"
                        style={{ borderColor: surface.textAccent }}
                      >
                        <div
                          className="w-16 h-16 rounded-2xl border flex items-center justify-center"
                          style={{
                            borderColor: surface.cardBorder,
                            backgroundColor: surface.subtleSurface,
                          }}
                        >
                          {renderWelcomeCoverIcon('w-7 h-7')}
                        </div>
                      </motion.div>
                      <p
                        className="text-xs font-mono mt-4 tabular-nums"
                        style={{ color: surface.textSecondary }}
                      >
                        {pages.counter
                          ? `${config.timerMode === 'countdown' ? 'COUNTDOWN' : 'TIMELINE'} · ${config.startDate}`
                          : occasionLabel}
                      </p>
                    </div>

                    <motion.button
                      type="button"
                      onClick={handleEnterSurprise}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.97 }}
                      className="w-full py-5 px-6 rounded-2xl font-medium text-base inline-flex items-center justify-center gap-2.5 cursor-pointer"
                      style={primaryCtaStyle}
                    >
                      <Sparkles className="w-5 h-5" aria-hidden="true" />
                      <span>{config.enterButtonText}</span>
                    </motion.button>
                  </div>
                </div>
              </motion.main>
            ) : isMixtapeDesign ? (
              /* RETRO MIXTAPE LOUNGE COVER — 3D SPINNING VINYL + SOUND EQUALIZER DECK */
              <motion.main
                initial={{ opacity: 0 }}
                animate={{ opacity: isLeavingWelcome ? 0 : 1 }}
                transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
                className="relative min-h-screen w-full flex flex-col items-center justify-between px-5 py-9 sm:py-12 overflow-hidden"
              >
                <WelcomeHeartCanvas
                  theme={theme}
                  visual={welcomeVisual}
                  isTransitioningOut={isLeavingWelcome}
                />

                {/* Top Mixtape Side A Bar */}
                <div className="relative z-10 w-full max-w-2xl flex items-center justify-between gap-4 pt-1">
                  <div className="inline-flex items-center gap-2 text-xs uppercase tracking-widest" style={{ color: theme.textAccent }}>
                    {(relation === 'friend' || relation === 'brother' || config.occasion === 'friendship') && (
                      <Crown className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    <span>
                      {relation === 'friend' || relation === 'brother' || config.occasion === 'friendship'
                        ? 'Side A · Bhaichara On Top'
                        : `Side A · ${occasionLabel}`}
                    </span>
                  </div>
                  <div className="flex items-end gap-1 h-4" aria-hidden="true">
                    {[0.45, 0.9, 0.65, 1.0, 0.55].map((hScale, barIdx) => (
                      <motion.span
                        key={barIdx}
                        animate={{ scaleY: [0.35, hScale, 0.4] }}
                        transition={{
                          repeat: Infinity,
                          duration: 0.9 + barIdx * 0.14,
                          ease: 'easeInOut',
                        }}
                        className="w-1 h-4 rounded-full origin-bottom"
                        style={{ backgroundColor: theme.textAccent }}
                      />
                    ))}
                  </div>
                </div>

                {/* Bottom Opaque Liner Card (Zero backdrop-filter over WebGL) */}
                <div
                  className="relative z-10 max-w-xl w-full mx-auto rounded-2xl border p-6 sm:p-8 text-center mt-auto"
                  style={{
                    backgroundColor: 'rgba(11, 15, 26, 0.92)',
                    borderColor: surface.cardBorder,
                    boxShadow: surface.cardShadow,
                  }}
                >
                  {recipientName && (
                    <p
                      className="text-xs tracking-widest uppercase mb-2"
                      style={{ color: theme.textAccent, fontFamily: font.bodyFont }}
                    >
                      Mixtape Edition For {recipientName}
                    </p>
                  )}

                  <h1
                    className="font-semibold tracking-tight text-balance mb-2.5"
                    style={{
                      fontFamily: font.displayFont,
                      fontSize: 'clamp(1.85rem, 4.2vw, 2.85rem)',
                      color: theme.textPrimary,
                    }}
                  >
                    {config.welcomeHeading}
                  </h1>

                  <p
                    className="opacity-90 max-w-md mx-auto mb-6 leading-relaxed"
                    style={{
                      fontFamily: font.bodyFont,
                      fontSize: textSize.bodyText,
                      color: theme.textSecondary,
                    }}
                  >
                    {config.welcomeSubtitle}
                  </p>

                  <motion.button
                    type="button"
                    onClick={handleEnterSurprise}
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.96 }}
                    className="inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-2xl font-medium text-sm sm:text-base transition-shadow focus-visible:outline-2 focus-visible:outline-white cursor-pointer"
                    style={{
                      background: theme.buttonBg,
                      color: theme.buttonText,
                      boxShadow: theme.buttonGlow,
                    }}
                  >
                    <Disc3 className="w-5 h-5" aria-hidden="true" />
                    <span>{config.enterButtonText}</span>
                  </motion.button>
                </div>
              </motion.main>
            ) : (
              /* VELVET GLOW COVER — 3D FLOATING CRYSTAL HEART */
              <motion.main
                initial={{ opacity: 0 }}
                animate={{ opacity: isLeavingWelcome ? 0 : 1 }}
                transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
                className="relative min-h-screen w-full flex flex-col items-center justify-between px-6 py-10 sm:py-14 overflow-hidden"
              >
                <WelcomeHeartCanvas
                  theme={theme}
                  visual={welcomeVisual}
                  isTransitioningOut={isLeavingWelcome}
                />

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
            )}
          </PageTurnTransition>
        )}

        {/* SCENE 2: INTERACTIVE SURPRISE REVEAL (7 DISTINCT EXPERIENCES) */}
        {phase === 'envelope' && pages.envelope && (
          <PageTurnTransition key="scene-envelope" animation={resolvedPageAnimation}>
            {revealStyle === 'balloon-pop' ? (
              <BalloonPopScene
                recipientName={recipientName}
                relation={config.recipientRelation || 'special'}
                sounds={config.sounds}
                theme={theme}
                font={font}
                onComplete={() => setPhase('story')}
              />
            ) : revealStyle === 'star-constellation' ? (
              <ConstellationScene
                recipientName={recipientName}
                relation={relation}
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
                      : revealStyle === 'cake-candles'
                        ? 'Interactive 3D birthday cake'
                        : revealStyle === 'friendship-vault'
                          ? 'Interactive 3D friendship vault'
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
                  ) : revealStyle === 'cake-candles' ? (
                    <BirthdayCakeScene
                      theme={theme}
                      stage={cakeStage}
                      onCakeClick={handleCakeBlow}
                    />
                  ) : revealStyle === 'friendship-vault' ? (
                    <FriendshipVaultScene
                      theme={theme}
                      stage={vaultStage}
                      onVaultClick={handleVaultLaunch}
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
                        : revealStyle === 'cake-candles'
                          ? cakeStepCaption[cakeStage]
                          : revealStyle === 'friendship-vault'
                            ? vaultStepCaption[vaultStage]
                            : envelopeStepCaption[envelopeStage]}
                  </p>
                </div>

                {/* Bottom Unified Compact Action Dock (zero backdrop-filter over WebGL) */}
                <div className="relative z-10 pb-8 px-6 flex justify-center">
                  {(revealStyle === 'gift-box'
                    ? giftStage
                    : revealStyle === 'sky-lanterns'
                      ? lanternStage
                      : revealStyle === 'cake-candles'
                        ? cakeStage
                        : revealStyle === 'friendship-vault'
                          ? vaultStage
                          : envelopeStage) === 'idle' ? (
                    <button
                      type="button"
                      onClick={
                        revealStyle === 'gift-box'
                          ? handleGiftOpen
                          : revealStyle === 'sky-lanterns'
                            ? handleLanternLight
                            : revealStyle === 'cake-candles'
                              ? handleCakeBlow
                              : revealStyle === 'friendship-vault'
                                ? handleVaultLaunch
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
                      {revealStyle === 'friendship-vault' && (
                        <Sparkles className="w-4 h-4" aria-hidden="true" />
                      )}
                      <span>
                        {revealStyle === 'gift-box'
                          ? 'Unwrap Gift Box ♡'
                          : revealStyle === 'sky-lanterns'
                            ? 'Light & Release Lanterns ✨'
                            : revealStyle === 'cake-candles'
                              ? 'Blow Out Candles 🎂'
                              : revealStyle === 'friendship-vault'
                                ? 'Fist-Bump & Launch Fireworks 🤜🤛'
                                : 'Open Envelope ♡'}
                      </span>
                    </button>
                  ) : (revealStyle === 'gift-box'
                      ? giftStage
                      : revealStyle === 'sky-lanterns'
                        ? lanternStage
                        : revealStyle === 'cake-candles'
                          ? cakeStage
                          : revealStyle === 'friendship-vault'
                            ? vaultStage
                            : envelopeStage) === 'ready' ? (
                    <button
                      type="button"
                      onClick={() => {
                        clearSequenceTimers();
                        setConfettiActive(false);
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

        {/* SCENES 3+: STORY REVEAL JOURNEY (5 GENUINELY DIFFERENT PAGE DESIGNS & ANIMATIONS) */}
        {phase === 'story' && (
          <PageTurnTransition key="scene-story" animation={resolvedPageAnimation}>
            <main className="relative min-h-screen w-full pb-24">
              {!surface.isLightPaper && !isBentoDesign && (
                <RomanticBackdropCanvas theme={theme} />
              )}

              <div className="relative z-10 pt-8 sm:pt-14">
                {(() => {
                  const orderedStorySections = resolveSectionOrder(config.sectionOrder);
                  const isSectionEnabled = (key: StorySectionKey): boolean => {
                    switch (key) {
                      case 'counter':
                        return pages.counter;
                      case 'message':
                        return pages.message;
                      case 'scratchCard':
                        return hasScratchCard;
                      case 'voiceNote':
                        return hasVoiceCard;
                      case 'capsules':
                        return pages.capsules;
                      case 'timeline':
                        return pages.timeline;
                      case 'photos':
                        return pages.photos;
                      case 'finalSurprise':
                        return pages.finalSurprise;
                      default:
                        return false;
                    }
                  };

                  const activeSections = orderedStorySections.filter(isSectionEnabled);
                  if (activeSections.length === 0) {
                    return (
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
                          {renderRelationIcon('w-8 h-8 mx-auto mb-4')}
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
                    );
                  }

                  const sectionMetaMap: Record<
                    StorySectionKey,
                    { short: string; track: string; editorialTitle: string; summary: string }
                  > = {
                    counter: {
                      short: config.timerMode === 'countdown' ? 'Countdown' : 'Story Clock',
                      track: config.timerMode === 'countdown' ? 'Countdown Intro' : 'Time Locked In',
                      editorialTitle: config.timerHeading || 'Time Held Together',
                      summary: `Anchor ${config.startDate} · Live IST Ticker`,
                    },
                    message: {
                      short: 'Letter',
                      track: 'Liner Notes Letter',
                      editorialTitle: config.messageHeading || 'Personal Letter',
                      summary: config.specialMessage.slice(0, 92) + (config.specialMessage.length > 92 ? '…' : ''),
                    },
                    scratchCard: {
                      short: 'Scratch Note',
                      track: 'Hidden Foil Track',
                      editorialTitle: config.scratchNote?.heading || 'Secret Scratch Note',
                      summary: config.scratchNote?.coverLabel || 'Tap or rub the metallic foil to uncover',
                    },
                    capsules: {
                      short: 'Open-When',
                      track: 'Bonus Sealed Cards',
                      editorialTitle: 'Open-When Keepsakes',
                      summary: `${(config.capsules || []).length} sealed keepsake cards waiting inside`,
                    },
                    voiceNote: {
                      short: 'Voice Note',
                      track: 'Voice Cassette',
                      editorialTitle: config.sounds.voiceNoteLabel || 'Personal Voice Recording',
                      summary: 'Recorded voice tape · Tap to listen',
                    },
                    timeline: {
                      short: 'Timeline',
                      track: 'Memory Timeline',
                      editorialTitle: 'Story Milestones',
                      summary: `${(config.milestones || []).length} story chapters & dates`,
                    },
                    photos: {
                      short: 'Photos',
                      track: 'Visual Gallery',
                      editorialTitle: 'Captured Memories',
                      summary: `${photos.length} ${photos.length === 1 ? 'photo memory' : 'photo memories'}`,
                    },
                    finalSurprise: {
                      short: 'Finale',
                      track: 'Outro & Keepsake',
                      editorialTitle: config.finalButtonText || 'Final Surprise',
                      summary: 'Tap to launch confetti & final keepsake wish',
                    },
                  };

                  const containerWidthClass = isBentoDesign || isEditorialDesign
                    ? 'max-w-6xl mx-auto px-4 sm:px-6'
                    : isScrapbookDesign || isMixtapeDesign
                      ? 'max-w-5xl mx-auto px-4 sm:px-6'
                      : '';

                  const renderCounterBlock = (compact: boolean) => {
                    if (isBentoDesign) {
                      return (
                        <div
                          className="rounded-2xl border p-6 sm:p-8 h-full flex flex-col justify-center"
                          style={{
                            backgroundColor: surface.cardBg,
                            borderColor: surface.cardBorder,
                            boxShadow: surface.cardShadow,
                          }}
                        >
                          <ElapsedStoryCounter
                            startDate={config.startDate}
                            startTime={config.startTime}
                            timerMode={config.timerMode || 'elapsed'}
                            heading={config.timerHeading}
                            subtitle={config.timerSubtitle}
                            surface={surface}
                            font={font}
                            textSize={textSize}
                            compact
                          />
                        </div>
                      );
                    }
                    if (isEditorialDesign) {
                      return (
                        <div
                          className="rounded-2xl border p-6 sm:p-8"
                          style={{
                            backgroundColor: surface.cardBg,
                            borderColor: surface.cardBorder,
                            boxShadow: surface.cardShadow,
                          }}
                        >
                          <p
                            className="text-xs tracking-widest uppercase mb-4 pb-3 border-b"
                            style={{
                              color: surface.textAccent,
                              borderColor: surface.dividerColor,
                            }}
                          >
                            {config.timerMode === 'countdown'
                              ? 'Chapter · Birthday Countdown'
                              : 'Chapter · Elapsed Time'}
                          </p>
                          <ElapsedStoryCounter
                            startDate={config.startDate}
                            startTime={config.startTime}
                            timerMode={config.timerMode || 'elapsed'}
                            heading={config.timerHeading}
                            subtitle={config.timerSubtitle}
                            surface={surface}
                            font={font}
                            textSize={textSize}
                            compact
                          />
                        </div>
                      );
                    }
                    if (isMixtapeDesign) {
                      return (
                        <div
                          className="rounded-2xl border p-6 sm:p-8 flex flex-col justify-between h-full"
                          style={{
                            backgroundColor: surface.cardBg,
                            borderColor: surface.cardBorder,
                            boxShadow: surface.cardShadow,
                          }}
                        >
                          <p
                            className="text-xs uppercase tracking-widest pb-3 mb-4 border-b"
                            style={{ color: surface.textAccent, borderColor: surface.dividerColor }}
                          >
                            Mixtape Clock · Live Tempo
                          </p>
                          <ElapsedStoryCounter
                            startDate={config.startDate}
                            startTime={config.startTime}
                            timerMode={config.timerMode || 'elapsed'}
                            heading={config.timerHeading}
                            subtitle={config.timerSubtitle}
                            surface={surface}
                            font={font}
                            textSize={textSize}
                            compact
                          />
                        </div>
                      );
                    }
                    if (isScrapbookDesign) {
                      return (
                        <div className="rotate-[0.6deg]">
                          <ElapsedStoryCounter
                            startDate={config.startDate}
                            startTime={config.startTime}
                            timerMode={config.timerMode || 'elapsed'}
                            heading={config.timerHeading}
                            subtitle={config.timerSubtitle}
                            surface={surface}
                            font={font}
                            textSize={textSize}
                            compact={compact}
                          />
                        </div>
                      );
                    }
                    return (
                      <ElapsedStoryCounter
                        startDate={config.startDate}
                        startTime={config.startTime}
                        timerMode={config.timerMode || 'elapsed'}
                        heading={config.timerHeading}
                        subtitle={config.timerSubtitle}
                        surface={surface}
                        font={font}
                        textSize={textSize}
                      />
                    );
                  };

                  const renderSingleSection = (key: StorySectionKey, compactMode = false) => {
                    switch (key) {
                      case 'counter':
                        return compactMode || isBentoDesign || isEditorialDesign || isMixtapeDesign || isScrapbookDesign ? (
                          <div key={key} className={compactMode ? '' : `${containerWidthClass} mb-6 sm:mb-8`}>
                            {renderCounterBlock(compactMode)}
                          </div>
                        ) : (
                          <div key={key}>{renderCounterBlock(false)}</div>
                        );

                      case 'message':
                        if (compactMode || isBentoDesign || isEditorialDesign || isMixtapeDesign) {
                          return (
                            <div key={key} className={compactMode ? '' : `${containerWidthClass} mb-6 sm:mb-8`}>
                              {renderPersonalMessageCard(compactMode || isBentoDesign || isMixtapeDesign)}
                            </div>
                          );
                        }
                        return (
                          <motion.section
                            key={key}
                            initial={{ opacity: 0, y: 24 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true, amount: 0.2 }}
                            transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
                            className={`w-full max-w-3xl mx-auto px-4 sm:px-6 ${
                              isScrapbookDesign ? 'mb-8 -rotate-[0.6deg]' : 'py-10'
                            }`}
                            aria-label="Personal message"
                          >
                            {renderPersonalMessageCard(false)}
                          </motion.section>
                        );

                      case 'scratchCard':
                        return compactMode || isBentoDesign || isEditorialDesign || isMixtapeDesign || isScrapbookDesign ? (
                          <div key={key} className={compactMode ? '' : `${containerWidthClass} mb-6 sm:mb-8`}>
                            <div className={isScrapbookDesign ? '-rotate-[0.6deg]' : undefined}>
                              <ScratchRevealCard
                                scratchNote={config.scratchNote}
                                sounds={config.sounds}
                                surface={surface}
                                font={font}
                                textSize={textSize}
                                compact
                              />
                            </div>
                          </div>
                        ) : (
                          <ScratchRevealCard
                            key={key}
                            scratchNote={config.scratchNote}
                            sounds={config.sounds}
                            surface={surface}
                            font={font}
                            textSize={textSize}
                          />
                        );

                      case 'voiceNote':
                        return compactMode || isBentoDesign || isEditorialDesign || isMixtapeDesign || isScrapbookDesign ? (
                          <div key={key} className={compactMode ? '' : `${containerWidthClass} mb-6 sm:mb-8`}>
                            <div className={isScrapbookDesign ? 'rotate-[0.6deg]' : undefined}>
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
                            </div>
                          </div>
                        ) : (
                          <VoiceCassettePlayer
                            key={key}
                            voiceUrl={config.sounds.voiceNote}
                            label={config.sounds.voiceNoteLabel}
                            recipientName={recipientName}
                            theme={theme}
                            surface={surface}
                            font={font}
                            textSize={textSize}
                          />
                        );

                      case 'capsules':
                        return (
                          <OpenWhenCapsules
                            key={key}
                            capsules={config.capsules || []}
                            sounds={config.sounds}
                            surface={surface}
                            font={font}
                            textSize={textSize}
                          />
                        );

                      case 'timeline':
                        return (
                          <MilestoneTimeline
                            key={key}
                            milestones={config.milestones || []}
                            surface={surface}
                            font={font}
                            textSize={textSize}
                          />
                        );

                      case 'photos':
                        return config.galleryStyle === 'polaroid-stack' ? (
                          <PolaroidStackGallery
                            key={key}
                            photos={photos}
                            sounds={config.sounds}
                            theme={theme}
                            surface={surface}
                            font={font}
                            textSize={textSize}
                          />
                        ) : (
                          <PhotoMemoriesCarousel
                            key={key}
                            photos={photos}
                            sounds={config.sounds}
                            theme={theme}
                            surface={surface}
                            font={font}
                            textSize={textSize}
                          />
                        );

                      case 'finalSurprise':
                        return (
                          <motion.section
                            key={key}
                            initial={{ opacity: 0, y: 20 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true, amount: 0.2 }}
                            transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
                            className="w-full max-w-2xl mx-auto px-4 sm:px-6 pt-6 pb-8 text-center"
                            aria-label="Final surprise"
                          >
                            <motion.button
                              type="button"
                              onClick={handleFinalSurprise}
                              whileHover={{ scale: 1.04 }}
                              whileTap={{ scale: 0.96 }}
                              className="inline-flex items-center justify-center gap-2.5 px-8 py-4 rounded-2xl font-medium text-base sm:text-lg transition-shadow focus-visible:outline-2 focus-visible:outline-white cursor-pointer"
                              style={primaryCtaStyle}
                            >
                              <Heart className="w-5 h-5 fill-current" aria-hidden="true" />
                              <span>{config.finalButtonText}</span>
                            </motion.button>
                          </motion.section>
                        );
                    }
                  };

                  /* ────────────────────────────────────────────────────────────────────────────
                   * DESIGN 1 · EDITORIAL MONOGRAPH — INTERACTIVE MULTI-PAGE FLIP-BOOK
                   * ──────────────────────────────────────────────────────────────────────────── */
                  if (isEditorialDesign) {
                    const safeIdx = Math.min(editorialSpreadIndex, activeSections.length - 1);
                    const currentSectionKey = activeSections[safeIdx];

                    return (
                      <div className="max-w-5xl mx-auto px-4 sm:px-6">
                        <header className="pt-2 pb-6 text-center">
                          <div
                            className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-xs tracking-widest uppercase mb-2.5"
                            style={{ color: surface.textAccent, fontFamily: font.bodyFont }}
                          >
                            <span>{recipientName ? `Dedicated to ${recipientName}` : 'Special Keepsake'}</span>
                            <span aria-hidden="true">·</span>
                            <span>{occasionLabel}</span>
                            {pages.counter && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="tabular-nums">{config.startDate}</span>
                              </>
                            )}
                          </div>
                          <h1
                            className="font-semibold tracking-tight text-balance mb-4"
                            style={{
                              fontFamily: font.displayFont,
                              fontSize: textSize.heroHeading,
                              color: surface.textPrimary,
                            }}
                          >
                            {surprise.title || config.welcomeHeading}
                          </h1>

                          {/* Flip-Book Toolbar: Chapter Tabs + Page Mode Toggle */}
                          <div
                            className="flex flex-wrap items-center justify-between gap-3 py-3 border-y mt-4"
                            style={{ borderColor: surface.dividerColor }}
                          >
                            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar max-w-full">
                              {activeSections.map((secKey, idx) => {
                                const isCurrent = !editorialFullView && idx === safeIdx;
                                return (
                                  <button
                                    key={secKey}
                                    type="button"
                                    onClick={() => {
                                      setEditorialFullView(false);
                                      setEditorialSpreadIndex(idx);
                                    }}
                                    className="px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-all cursor-pointer border"
                                    style={{
                                      backgroundColor: isCurrent ? surface.textPrimary : 'transparent',
                                      color: isCurrent ? '#FAF6F0' : surface.textSecondary,
                                      borderColor: isCurrent ? surface.textPrimary : surface.dividerColor,
                                    }}
                                  >
                                    {String(idx + 1).padStart(2, '0')} · {sectionMetaMap[secKey].short}
                                  </button>
                                );
                              })}
                            </div>

                            <button
                              type="button"
                              onClick={() => setEditorialFullView((v) => !v)}
                              className="px-3 py-1.5 rounded-lg text-xs font-medium border inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                              style={{
                                borderColor: surface.dividerColor,
                                color: surface.textPrimary,
                                backgroundColor: surface.subtleSurface,
                              }}
                            >
                              {editorialFullView ? (
                                <>
                                  <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>Flip-Book Mode</span>
                                </>
                              ) : (
                                <>
                                  <ScrollText className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>Read All Pages</span>
                                </>
                              )}
                            </button>
                          </div>
                        </header>

                        {!editorialFullView ? (
                          <div className="pb-12">
                            <AnimatePresence mode="wait">
                              <PageTurnTransition
                                key={`ed-page-${currentSectionKey}`}
                                animation={resolvedPageAnimation}
                              >
                                <div
                                  className="rounded-2xl border p-5 sm:p-10 min-h-[54vh] flex flex-col justify-between relative"
                                  style={{
                                    backgroundColor: surface.cardBg,
                                    borderColor: surface.cardBorder,
                                    boxShadow: surface.cardShadow,
                                  }}
                                >
                                  <div
                                    className="flex items-center justify-between gap-2 pb-4 mb-6 border-b text-xs uppercase tracking-widest"
                                    style={{ borderColor: surface.dividerColor, color: surface.textAccent }}
                                  >
                                    <span>
                                      Chapter {String(safeIdx + 1).padStart(2, '0')} · {sectionMetaMap[currentSectionKey].editorialTitle}
                                    </span>
                                    <span className="tabular-nums" style={{ color: surface.textSecondary }}>
                                      Page {safeIdx + 1} / {activeSections.length}
                                    </span>
                                  </div>

                                  <div className="my-auto">
                                    {renderSingleSection(currentSectionKey, true)}
                                  </div>

                                  <div
                                    className="flex items-center justify-between gap-3 pt-6 mt-8 border-t"
                                    style={{ borderColor: surface.dividerColor }}
                                  >
                                    <button
                                      type="button"
                                      disabled={safeIdx === 0}
                                      onClick={() => setEditorialSpreadIndex((i) => Math.max(0, i - 1))}
                                      className="min-h-[42px] px-4 py-2 rounded-xl border text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 disabled:opacity-35 cursor-pointer"
                                      style={{
                                        borderColor: surface.cardBorder,
                                        color: surface.textPrimary,
                                        backgroundColor: surface.subtleSurface,
                                      }}
                                    >
                                      <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                                      <span>Previous Page</span>
                                    </button>

                                    <span
                                      className="hidden sm:inline text-xs tabular-nums"
                                      style={{ color: surface.textSecondary }}
                                    >
                                      Spread {safeIdx + 1} of {activeSections.length}
                                    </span>

                                    {safeIdx < activeSections.length - 1 ? (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setEditorialSpreadIndex((i) => Math.min(activeSections.length - 1, i + 1))
                                        }
                                        className="min-h-[42px] px-5 py-2 rounded-xl text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 cursor-pointer"
                                        style={primaryCtaStyle}
                                      >
                                        <span>Next Page · {sectionMetaMap[activeSections[safeIdx + 1]].short}</span>
                                        <ChevronRight className="w-4 h-4" aria-hidden="true" />
                                      </button>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={() => setEditorialSpreadIndex(0)}
                                        className="min-h-[42px] px-4 py-2 rounded-xl border text-xs sm:text-sm font-medium cursor-pointer"
                                        style={{
                                          borderColor: surface.cardBorder,
                                          color: surface.textPrimary,
                                        }}
                                      >
                                        Back to Page 1
                                      </button>
                                    )}
                                  </div>
                                </div>
                              </PageTurnTransition>
                            </AnimatePresence>
                          </div>
                        ) : (
                          <div className="space-y-8 pb-12">
                            {activeSections.map((k, idx) => (
                              <SectionMotionStage key={k} animation={resolvedPageAnimation} index={idx}>
                                {renderSingleSection(k)}
                              </SectionMotionStage>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  }

                  /* ────────────────────────────────────────────────────────────────────────────
                   * DESIGN 2 · ARCHITECTURAL BENTO — MODULAR INTERACTIVE GRID + FOCUS STAGE
                   * ──────────────────────────────────────────────────────────────────────────── */
                  if (isBentoDesign) {
                    const activeFocusIdx = bentoFocusKey ? activeSections.indexOf(bentoFocusKey) : -1;

                    return (
                      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-2 pb-16">
                        <div
                          className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-6 border-b"
                          style={{ borderColor: surface.dividerColor }}
                        >
                          <div>
                            <h1
                              className="text-2xl sm:text-3xl font-semibold tracking-tight"
                              style={{ fontFamily: font.displayFont, color: surface.textPrimary }}
                            >
                              {surprise.title ||
                                (recipientName ? `For ${recipientName}` : config.welcomeHeading)}
                            </h1>
                            <p className="text-xs font-mono mt-1" style={{ color: surface.textAccent }}>
                              {recipientName ? `${recipientName} · ` : ''}
                              {occasionLabel} · {activeSections.length} Modules
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              setBentoFocusKey(null);
                              setBentoFullView((v) => !v);
                            }}
                            className="min-h-[38px] px-3.5 py-1.5 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                            style={{
                              borderColor: surface.cardBorder,
                              backgroundColor: surface.cardBg,
                              color: surface.textPrimary,
                            }}
                          >
                            {bentoFullView ? (
                              <>
                                <Grid className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Bento Grid View</span>
                              </>
                            ) : (
                              <>
                                <ScrollText className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Expand Full Scroll</span>
                              </>
                            )}
                          </button>
                        </div>

                        {bentoFocusKey && activeFocusIdx !== -1 ? (
                          <AnimatePresence mode="wait">
                            <PageTurnTransition
                              key={`bento-focus-${bentoFocusKey}`}
                              animation={resolvedPageAnimation}
                            >
                              <div
                                className="rounded-2xl border p-5 sm:p-8 space-y-6"
                                style={{
                                  backgroundColor: surface.cardBg,
                                  borderColor: surface.cardBorder,
                                  boxShadow: surface.cardShadow,
                                }}
                              >
                                <div
                                  className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b"
                                  style={{ borderColor: surface.dividerColor }}
                                >
                                  <button
                                    type="button"
                                    onClick={() => setBentoFocusKey(null)}
                                    className="px-3.5 py-2 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                                    style={{
                                      borderColor: surface.cardBorder,
                                      color: surface.textPrimary,
                                      backgroundColor: surface.subtleSurface,
                                    }}
                                  >
                                    <Grid className="w-3.5 h-3.5" aria-hidden="true" />
                                    <span>All Bento Modules</span>
                                  </button>

                                  <div className="flex items-center gap-2">
                                    <button
                                      type="button"
                                      disabled={activeFocusIdx === 0}
                                      onClick={() => setBentoFocusKey(activeSections[activeFocusIdx - 1])}
                                      className="p-2 rounded-lg border disabled:opacity-35 cursor-pointer"
                                      style={{ borderColor: surface.cardBorder, color: surface.textPrimary }}
                                      aria-label="Previous module"
                                    >
                                      <ChevronLeft className="w-4 h-4" />
                                    </button>
                                    <span className="text-xs font-mono tabular-nums" style={{ color: surface.textAccent }}>
                                      {String(activeFocusIdx + 1).padStart(2, '0')} / {String(activeSections.length).padStart(2, '0')}
                                    </span>
                                    <button
                                      type="button"
                                      disabled={activeFocusIdx === activeSections.length - 1}
                                      onClick={() => setBentoFocusKey(activeSections[activeFocusIdx + 1])}
                                      className="p-2 rounded-lg border disabled:opacity-35 cursor-pointer"
                                      style={{ borderColor: surface.cardBorder, color: surface.textPrimary }}
                                      aria-label="Next module"
                                    >
                                      <ChevronRight className="w-4 h-4" />
                                    </button>
                                  </div>
                                </div>

                                {renderSingleSection(bentoFocusKey, true)}
                              </div>
                            </PageTurnTransition>
                          </AnimatePresence>
                        ) : !bentoFullView ? (
                          <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
                            {activeSections.map((key, idx) => {
                              const spanClass =
                                key === 'counter'
                                  ? 'md:col-span-5'
                                  : key === 'message'
                                    ? 'md:col-span-7'
                                    : key === 'finalSurprise'
                                      ? 'md:col-span-12'
                                      : 'md:col-span-6';
                              const meta = sectionMetaMap[key];

                              return (
                                <SectionMotionStage
                                  key={key}
                                  animation={resolvedPageAnimation}
                                  index={idx}
                                  className={spanClass}
                                >
                                  <div
                                    className="h-full rounded-2xl border p-5 sm:p-6 flex flex-col justify-between gap-4 transition-transform hover:-translate-y-0.5"
                                    style={{
                                      backgroundColor: surface.cardBg,
                                      borderColor: surface.cardBorder,
                                      boxShadow: surface.cardShadow,
                                    }}
                                  >
                                    <div className="flex items-center justify-between gap-2 pb-3 border-b" style={{ borderColor: surface.dividerColor }}>
                                      <span className="text-xs font-mono uppercase tracking-wider" style={{ color: surface.textAccent }}>
                                        {String(idx + 1).padStart(2, '0')} // {meta.short}
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() => setBentoFocusKey(key)}
                                        className="px-2.5 py-1 rounded-lg border text-xs inline-flex items-center gap-1 cursor-pointer hover:opacity-85"
                                        style={{
                                          borderColor: surface.cardBorder,
                                          color: surface.textPrimary,
                                          backgroundColor: surface.subtleSurface,
                                        }}
                                      >
                                        <Maximize2 className="w-3 h-3" aria-hidden="true" />
                                        <span>Open</span>
                                      </button>
                                    </div>

                                    {key === 'counter' ? (
                                      <ElapsedStoryCounter
                                        startDate={config.startDate}
                                        startTime={config.startTime}
                                        timerMode={config.timerMode || 'elapsed'}
                                        heading={config.timerHeading}
                                        subtitle={config.timerSubtitle}
                                        surface={surface}
                                        font={font}
                                        textSize={textSize}
                                        compact
                                      />
                                    ) : key === 'finalSurprise' ? (
                                      <div className="flex flex-wrap items-center justify-between gap-4 py-2">
                                        <div>
                                          <h3 className="text-lg font-semibold" style={{ fontFamily: font.displayFont }}>
                                            {meta.editorialTitle}
                                          </h3>
                                          <p className="text-xs mt-0.5" style={{ color: surface.textSecondary }}>
                                            {meta.summary}
                                          </p>
                                        </div>
                                        <button
                                          type="button"
                                          onClick={handleFinalSurprise}
                                          className="px-6 py-3 rounded-xl font-medium text-sm inline-flex items-center gap-2 cursor-pointer"
                                          style={primaryCtaStyle}
                                        >
                                          <Heart className="w-4 h-4 fill-current" aria-hidden="true" />
                                          <span>{config.finalButtonText}</span>
                                        </button>
                                      </div>
                                    ) : key === 'photos' && photos.length > 0 ? (
                                      <button
                                        type="button"
                                        onClick={() => setBentoFocusKey('photos')}
                                        className="text-left space-y-3 cursor-pointer group"
                                      >
                                        <div className="grid grid-cols-3 gap-2">
                                          {photos.slice(0, 3).map((p) => (
                                            <img
                                              key={p.id}
                                              src={p.url}
                                              alt={p.caption || 'Memory thumbnail'}
                                              referrerPolicy="no-referrer"
                                              className="w-full h-24 rounded-xl object-cover border"
                                              style={{ borderColor: surface.cardBorder }}
                                            />
                                          ))}
                                        </div>
                                        <p className="text-xs font-medium group-hover:underline" style={{ color: surface.textAccent }}>
                                          {meta.summary} — Click to open interactive gallery →
                                        </p>
                                      </button>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={() => setBentoFocusKey(key)}
                                        className="text-left space-y-2 cursor-pointer group my-auto"
                                      >
                                        <h3
                                          className="text-lg sm:text-xl font-semibold"
                                          style={{ fontFamily: font.displayFont, color: surface.textPrimary }}
                                        >
                                          {meta.editorialTitle}
                                        </h3>
                                        <p className="text-sm leading-relaxed line-clamp-3" style={{ color: surface.textSecondary }}>
                                          {meta.summary}
                                        </p>
                                        <span className="inline-block text-xs font-medium pt-1 group-hover:underline" style={{ color: surface.textAccent }}>
                                          Open Interactive Module →
                                        </span>
                                      </button>
                                    )}
                                  </div>
                                </SectionMotionStage>
                              );
                            })}
                          </div>
                        ) : (
                          <div className="space-y-6">
                            {activeSections.map((k, idx) => (
                              <SectionMotionStage key={k} animation={resolvedPageAnimation} index={idx}>
                                {renderSingleSection(k)}
                              </SectionMotionStage>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  }

                  /* ────────────────────────────────────────────────────────────────────────────
                   * DESIGN 3 · RETRO MIXTAPE LOUNGE — PLAYABLE TRACK CONSOLE + VINYL DECK
                   * ──────────────────────────────────────────────────────────────────────────── */
                  if (isMixtapeDesign) {
                    const safeTrackIdx = Math.min(mixtapeTrackIndex, activeSections.length - 1);
                    const currentTrackKey = activeSections[safeTrackIdx];

                    return (
                      <div className="max-w-5xl mx-auto px-4 sm:px-6 pb-16">
                        <header
                          className="rounded-2xl border p-5 sm:p-7 mb-6 flex flex-wrap items-center justify-between gap-4"
                          style={{
                            backgroundColor: surface.cardBg,
                            borderColor: surface.cardBorder,
                            boxShadow: surface.cardShadow,
                          }}
                        >
                          <div className="flex items-center gap-4">
                            <motion.div
                              animate={{ rotate: 360 }}
                              transition={{ repeat: Infinity, duration: 9, ease: 'linear' }}
                              className="w-12 h-12 rounded-full border-2 flex items-center justify-center shrink-0"
                              style={{
                                borderColor: surface.textAccent,
                                background: 'radial-gradient(circle, rgba(255,255,255,0.16) 0%, rgba(0,0,0,0.6) 62%)',
                              }}
                              aria-hidden="true"
                            >
                              <Disc3 className="w-5 h-5" style={{ color: surface.textAccent }} />
                            </motion.div>
                            <div>
                              <p
                                className="text-xs uppercase tracking-widest mb-1 inline-flex items-center gap-1.5"
                                style={{ color: surface.textAccent }}
                              >
                                {(relation === 'friend' || relation === 'brother' || config.occasion === 'friendship') && (
                                  <Crown className="w-3.5 h-3.5" aria-hidden="true" />
                                )}
                                <span>
                                  {recipientName ? `Mixtape For ${recipientName}` : 'Keepsake Mixtape'} ·{' '}
                                  {relation === 'friend' || relation === 'brother' || config.occasion === 'friendship'
                                    ? 'Bhaichara On Top'
                                    : occasionLabel}
                                </span>
                              </p>
                              <h1
                                className="text-xl sm:text-3xl font-semibold tracking-tight"
                                style={{ fontFamily: font.displayFont, color: surface.textPrimary }}
                              >
                                {surprise.title || config.welcomeHeading}
                              </h1>
                            </div>
                          </div>

                          <div className="flex items-center gap-3">
                            <div className="flex items-end gap-1 h-5" aria-hidden="true">
                              {[0.5, 0.95, 0.6, 1.0, 0.72].map((hScale, barIdx) => (
                                <motion.span
                                  key={barIdx}
                                  animate={{ scaleY: [0.3, hScale, 0.35] }}
                                  transition={{
                                    repeat: Infinity,
                                    duration: 0.8 + barIdx * 0.12,
                                    ease: 'easeInOut',
                                  }}
                                  className="w-1 h-5 rounded-full origin-bottom"
                                  style={{ backgroundColor: surface.textAccent }}
                                />
                              ))}
                            </div>
                            <button
                              type="button"
                              onClick={() => setMixtapeFullView((v) => !v)}
                              className="px-3 py-1.5 rounded-xl border text-xs font-medium cursor-pointer"
                              style={{
                                borderColor: surface.cardBorder,
                                color: surface.textPrimary,
                                backgroundColor: surface.subtleSurface,
                              }}
                            >
                              {mixtapeFullView ? 'Deck Mode' : 'Full Side A/B'}
                            </button>
                          </div>
                        </header>

                        {!mixtapeFullView ? (
                          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                            {/* Left: Side A / B Interactive Tracklist */}
                            <aside
                              className="lg:col-span-4 rounded-2xl border p-4 space-y-2"
                              style={{
                                backgroundColor: surface.cardBg,
                                borderColor: surface.cardBorder,
                                boxShadow: surface.cardShadow,
                              }}
                            >
                              <div className="flex items-center justify-between px-2 pb-2 border-b text-xs font-mono uppercase tracking-wider" style={{ borderColor: surface.dividerColor, color: surface.textAccent }}>
                                <span>Tracklist · {activeSections.length} Tracks</span>
                                <span>Side A/B</span>
                              </div>
                              {activeSections.map((trackKey, idx) => {
                                const active = idx === safeTrackIdx;
                                const meta = sectionMetaMap[trackKey];
                                return (
                                  <button
                                    key={trackKey}
                                    type="button"
                                    onClick={() => setMixtapeTrackIndex(idx)}
                                    className="w-full text-left px-3 py-2.5 rounded-xl border transition-all flex items-center justify-between gap-2 cursor-pointer"
                                    style={{
                                      backgroundColor: active ? surface.subtleSurface : 'transparent',
                                      borderColor: active ? surface.textAccent : 'transparent',
                                    }}
                                  >
                                    <div className="min-w-0">
                                      <p className="text-[11px] font-mono tabular-nums" style={{ color: surface.textAccent }}>
                                        Track {String(idx + 1).padStart(2, '0')}
                                      </p>
                                      <p className="text-sm font-medium truncate" style={{ color: surface.textPrimary }}>
                                        {meta.track}
                                      </p>
                                    </div>
                                    <ChevronRight
                                      className="w-4 h-4 shrink-0"
                                      style={{ color: active ? surface.textAccent : surface.textSecondary }}
                                    />
                                  </button>
                                );
                              })}
                            </aside>

                            {/* Right: Active Cassette Deck Stage */}
                            <div className="lg:col-span-8">
                              <AnimatePresence mode="wait">
                                <PageTurnTransition
                                  key={`mixtape-track-${currentTrackKey}`}
                                  animation={resolvedPageAnimation}
                                >
                                  <div
                                    className="rounded-2xl border p-5 sm:p-7 space-y-6"
                                    style={{
                                      backgroundColor: surface.cardBg,
                                      borderColor: surface.cardBorder,
                                      boxShadow: surface.cardShadow,
                                    }}
                                  >
                                    <div
                                      className="flex items-center justify-between gap-2 pb-3 border-b text-xs font-mono uppercase"
                                      style={{ borderColor: surface.dividerColor, color: surface.textAccent }}
                                    >
                                      <span>
                                        Now Playing · Track {String(safeTrackIdx + 1).padStart(2, '0')} — {sectionMetaMap[currentTrackKey].track}
                                      </span>
                                    </div>

                                    {renderSingleSection(currentTrackKey, true)}

                                    <div
                                      className="flex items-center justify-between gap-3 pt-4 border-t"
                                      style={{ borderColor: surface.dividerColor }}
                                    >
                                      <button
                                        type="button"
                                        disabled={safeTrackIdx === 0}
                                        onClick={() => setMixtapeTrackIndex((i) => Math.max(0, i - 1))}
                                        className="min-h-[40px] px-4 py-2 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 disabled:opacity-35 cursor-pointer"
                                        style={{ borderColor: surface.cardBorder, color: surface.textPrimary }}
                                      >
                                        <ChevronLeft className="w-4 h-4" />
                                        <span>Prev Track</span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setMixtapeTrackIndex((i) =>
                                            i < activeSections.length - 1 ? i + 1 : 0
                                          )
                                        }
                                        className="min-h-[40px] px-5 py-2 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                                        style={primaryCtaStyle}
                                      >
                                        <span>
                                          {safeTrackIdx < activeSections.length - 1
                                            ? `Next Track · ${sectionMetaMap[activeSections[safeTrackIdx + 1]].short}`
                                            : 'Replay Side A'}
                                        </span>
                                        <ChevronRight className="w-4 h-4" />
                                      </button>
                                    </div>
                                  </div>
                                </PageTurnTransition>
                              </AnimatePresence>
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-6">
                            {activeSections.map((k, idx) => (
                              <SectionMotionStage key={k} animation={resolvedPageAnimation} index={idx}>
                                {renderSingleSection(k)}
                              </SectionMotionStage>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  }

                  /* ────────────────────────────────────────────────────────────────────────────
                   * DESIGN 4 · SCRAPBOOK JOURNAL — STAGGERED CRAFT PINBOARD & TAPED COLLAGE
                   * ──────────────────────────────────────────────────────────────────────────── */
                  if (isScrapbookDesign) {
                    return (
                      <div className="max-w-5xl mx-auto px-4 sm:px-6 pb-16">
                        <header className="pt-4 pb-8 text-center">
                          <div
                            className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-xs tracking-widest uppercase mb-3"
                            style={{ color: surface.textAccent, fontFamily: font.bodyFont }}
                          >
                            <span>{recipientName ? `Crafted for ${recipientName}` : 'Handmade Scrapbook'}</span>
                            <span aria-hidden="true">·</span>
                            <span>{occasionLabel}</span>
                          </div>
                          <h1
                            className="font-semibold tracking-tight text-balance mb-4"
                            style={{
                              fontFamily: font.displayFont,
                              fontSize: textSize.heroHeading,
                              color: surface.textPrimary,
                            }}
                          >
                            {surprise.title || config.welcomeHeading}
                          </h1>

                          {/* Quick Jump Bookmark Strip */}
                          <div className="flex items-center justify-center flex-wrap gap-2 pt-2">
                            {activeSections.map((k, idx) => (
                              <a
                                key={k}
                                href={`#scrapbook-${k}`}
                                className="px-3 py-1 rounded-lg border border-dashed text-xs font-medium transition-transform hover:-translate-y-0.5"
                                style={{
                                  backgroundColor: surface.cardBg,
                                  borderColor: surface.cardBorder,
                                  color: surface.textPrimary,
                                }}
                              >
                                #{idx + 1} {sectionMetaMap[k].short}
                              </a>
                            ))}
                          </div>
                        </header>

                        <div className="grid grid-cols-1 md:grid-cols-12 gap-7 items-start">
                          {activeSections.map((k, idx) => {
                            const fullSpan =
                              k === 'photos' ||
                              k === 'timeline' ||
                              k === 'capsules' ||
                              k === 'finalSurprise';
                            const tiltClass =
                              idx % 2 === 0 ? 'md:-rotate-[0.8deg]' : 'md:rotate-[0.9deg] md:mt-5';
                            return (
                              <div
                                key={k}
                                id={`scrapbook-${k}`}
                                className={`${fullSpan ? 'md:col-span-12' : 'md:col-span-6'} ${tiltClass}`}
                              >
                                <SectionMotionStage animation={resolvedPageAnimation} index={idx}>
                                  {renderSingleSection(k, !fullSpan)}
                                </SectionMotionStage>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  }

                  /* ────────────────────────────────────────────────────────────────────────────
                   * DESIGN 5 · VELVET GLOW — LUMINOUS FLOATING SCROLLTELLING
                   * ──────────────────────────────────────────────────────────────────────────── */
                  return activeSections.map((k, idx) => (
                    <SectionMotionStage key={k} animation={resolvedPageAnimation} index={idx}>
                      {renderSingleSection(k)}
                    </SectionMotionStage>
                  ));
                })()}
              </div>
            </main>
          </PageTurnTransition>
        )}

        {/* EXITED / GOODBYE SCREEN */}
        {phase === 'exited' && (
          <PageTurnTransition key="scene-exited" animation={resolvedPageAnimation}>
            <main className="min-h-screen w-full flex items-center justify-center px-6 py-12 text-center">
              <ParallaxCard
                tiltMax={3}
                shiftMax={4}
                glareOpacity={surface.isLightPaper ? 0.02 : 0.07}
                className={`relative max-w-md w-full ${surface.radiusClass} p-8 sm:p-10 border overflow-hidden`}
                style={{
                  backgroundColor: surface.cardBg,
                  borderColor: surface.cardBorder,
                  boxShadow: surface.cardShadow,
                }}
              >
                {renderRelationIcon('w-8 h-8 mx-auto mb-4')}
                <h2
                  className="text-2xl sm:text-3xl font-semibold mb-3 text-balance"
                  style={{ fontFamily: font.displayFont, color: surface.textPrimary }}
                >
                  Keep Smiling ♡
                </h2>
                <p
                  className="text-sm sm:text-base leading-relaxed opacity-90"
                  style={{ fontFamily: font.bodyFont, color: surface.textSecondary }}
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
              className={`relative max-w-lg w-full ${surface.radiusClass} p-8 sm:p-10 border text-center shadow-2xl`}
              style={{
                background: surface.isLightPaper ? surface.cardBg : theme.bgGradient,
                borderColor: surface.cardBorder,
                boxShadow: surface.cardShadow,
                borderStyle: isScrapbookDesign ? 'dashed' : 'solid',
              }}
            >
              <button
                type="button"
                onClick={handleDismissModal}
                className="absolute top-4 right-4 p-2 rounded-full transition-colors cursor-pointer"
                style={{
                  backgroundColor: surface.subtleSurface,
                  color: surface.textPrimary,
                }}
                aria-label="Close final note"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>

              <div
                className="w-14 h-14 mx-auto mb-5 rounded-2xl flex items-center justify-center border"
                style={{
                  borderColor: surface.cardBorder,
                  backgroundColor: surface.subtleSurface,
                }}
              >
                {renderRelationIcon('w-7 h-7')}
              </div>

              <h3
                className="text-2xl sm:text-3xl font-semibold mb-4 text-balance"
                style={{ fontFamily: font.displayFont, color: surface.textPrimary }}
              >
                {relation === 'friend'
                  ? 'Bhaichara On Top Forever 👑'
                  : relation === 'brother' || relation === 'sibling'
                    ? 'Cheers To Always ✨'
                    : relation === 'father' || relation === 'parents'
                      ? 'With Gratitude Always 💛'
                      : relation === 'mother'
                        ? 'Forever Loved, Maa ♡'
                        : 'For Always ♡'}
              </h3>

              <p
                className="leading-relaxed mb-8 whitespace-pre-line"
                style={{
                  fontFamily: font.bodyFont,
                  fontSize: textSize.bodyText,
                  color: surface.textSecondary,
                }}
              >
                {config.finalNote}
              </p>

              <button
                type="button"
                onClick={handleExitWebsite}
                className="w-full sm:w-auto px-7 py-3.5 rounded-2xl font-medium text-sm sm:text-base transition-transform active:scale-95 cursor-pointer"
                style={primaryCtaStyle}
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
