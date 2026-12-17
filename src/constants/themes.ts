import type {
  AmbientEffectId,
  FontId,
  GalleryStyleId,
  OccasionId,
  PageAnimationId,
  PageDesignId,
  RecipientRelationId,
  RevealStyleId,
  StorySectionKey,
  SurpriseCapsule,
  SurpriseConfig,
  SurpriseMilestone,
  TextSizeId,
  ThemeId,
  WelcomeVisualId,
} from '../types/surprise';

export interface ThemePalette {
  id: ThemeId;
  name: string;
  description: string;
  swatches: [string, string, string];
  bgGradient: string;
  bgHex: string;
  fogHex: string;
  cardBg: string;
  cardBorder: string;
  cardGlow: string;
  textPrimary: string;
  textSecondary: string;
  textAccent: string;
  buttonBg: string;
  buttonText: string;
  buttonGlow: string;
  heartHex: string;
  heartEmissiveHex: string;
  envelopePaperHex: string;
  envelopeLiningHex: string;
  waxSealHex: string;
  ribbonHex: string;
  particleColors: [string, string, string];
}

export const THEMES: Record<ThemeId, ThemePalette> = {
  'blush-romance': {
    id: 'blush-romance',
    name: 'Blush Romance',
    description: 'Rose, deep plum & warm cream glow',
    swatches: ['#280E1E', '#F472B6', '#FFF1F2'],
    bgGradient:
      'radial-gradient(circle at 20% 18%, rgba(244, 114, 182, 0.36) 0%, transparent 46%), radial-gradient(circle at 82% 78%, rgba(225, 29, 72, 0.28) 0%, transparent 48%), radial-gradient(circle at 50% 42%, #5A183D 0%, #2B0D20 55%, #160711 100%)',
    bgHex: '#240B1B',
    fogHex: '#280C1E',
    cardBg: 'rgba(42, 14, 32, 0.72)',
    cardBorder: 'rgba(249, 168, 212, 0.28)',
    cardGlow: '0 24px 70px -15px rgba(244, 114, 182, 0.28)',
    textPrimary: '#FFF5F8',
    textSecondary: '#F5C6D9',
    textAccent: '#F9A8D4',
    buttonBg: 'linear-gradient(135deg, #E11D48 0%, #F472B6 100%)',
    buttonText: '#FFFFFF',
    buttonGlow: '0 12px 35px rgba(244, 114, 182, 0.45)',
    heartHex: '#FB7185',
    heartEmissiveHex: '#9F1239',
    envelopePaperHex: '#FCE7F3',
    envelopeLiningHex: '#F9A8D4',
    waxSealHex: '#BE123C',
    ribbonHex: '#F43F5E',
    particleColors: ['#F9A8D4', '#FDA4AF', '#FFF1F2'],
  },
  'dreamy-lavender': {
    id: 'dreamy-lavender',
    name: 'Dreamy Lavender',
    description: 'Lilac mist, deep violet & twilight pearl',
    swatches: ['#1A1033', '#C084FC', '#FAF5FF'],
    bgGradient:
      'radial-gradient(circle at 22% 18%, rgba(216, 180, 254, 0.32) 0%, transparent 46%), radial-gradient(circle at 80% 75%, rgba(232, 121, 249, 0.26) 0%, transparent 48%), radial-gradient(circle at 50% 42%, #43237A 0%, #211244 55%, #110924 100%)',
    bgHex: '#1C103A',
    fogHex: '#211244',
    cardBg: 'rgba(31, 20, 62, 0.72)',
    cardBorder: 'rgba(216, 180, 254, 0.28)',
    cardGlow: '0 24px 70px -15px rgba(192, 132, 252, 0.28)',
    textPrimary: '#FAF5FF',
    textSecondary: '#DDD6FE',
    textAccent: '#D8B4FE',
    buttonBg: 'linear-gradient(135deg, #9333EA 0%, #C084FC 100%)',
    buttonText: '#FFFFFF',
    buttonGlow: '0 12px 35px rgba(192, 132, 252, 0.45)',
    heartHex: '#C084FC',
    heartEmissiveHex: '#6B21A8',
    envelopePaperHex: '#F3E8FF',
    envelopeLiningHex: '#D8B4FE',
    waxSealHex: '#7E22CE',
    ribbonHex: '#A855F7',
    particleColors: ['#D8B4FE', '#E9D5FF', '#F5D0FE'],
  },
  'peach-glow': {
    id: 'peach-glow',
    name: 'Peach Glow',
    description: 'Warm peach, sunlit coral & soft ivory',
    swatches: ['#2E1510', '#FB923C', '#FFF7ED'],
    bgGradient:
      'radial-gradient(circle at 20% 20%, rgba(253, 186, 116, 0.34) 0%, transparent 46%), radial-gradient(circle at 80% 78%, rgba(251, 113, 133, 0.28) 0%, transparent 48%), radial-gradient(circle at 50% 42%, #5C251C 0%, #331410 55%, #1B0A08 100%)',
    bgHex: '#2C120E',
    fogHex: '#331410',
    cardBg: 'rgba(48, 22, 17, 0.74)',
    cardBorder: 'rgba(253, 186, 116, 0.28)',
    cardGlow: '0 24px 70px -15px rgba(251, 146, 60, 0.26)',
    textPrimary: '#FFF8F1',
    textSecondary: '#FED7AA',
    textAccent: '#FDBA74',
    buttonBg: 'linear-gradient(135deg, #F43F5E 0%, #FB923C 100%)',
    buttonText: '#FFFFFF',
    buttonGlow: '0 12px 35px rgba(251, 146, 60, 0.42)',
    heartHex: '#FB7185',
    heartEmissiveHex: '#C2410C',
    envelopePaperHex: '#FFEDD5',
    envelopeLiningHex: '#FDBA74',
    waxSealHex: '#E11D48',
    ribbonHex: '#F97316',
    particleColors: ['#FDBA74', '#FDA4AF', '#FFF7ED'],
  },
  'moonlit-ocean': {
    id: 'moonlit-ocean',
    name: 'Moonlit Ocean',
    description: 'Midnight sea, soft teal & starlight cyan',
    swatches: ['#091A2E', '#2DD4BF', '#F0F9FF'],
    bgGradient:
      'radial-gradient(circle at 20% 18%, rgba(94, 234, 212, 0.26) 0%, transparent 46%), radial-gradient(circle at 82% 76%, rgba(56, 189, 248, 0.28) 0%, transparent 48%), radial-gradient(circle at 50% 42%, #133A63 0%, #091E36 55%, #05101F 100%)',
    bgHex: '#081B30',
    fogHex: '#091E36',
    cardBg: 'rgba(10, 30, 52, 0.74)',
    cardBorder: 'rgba(103, 232, 249, 0.26)',
    cardGlow: '0 24px 70px -15px rgba(45, 212, 191, 0.26)',
    textPrimary: '#F0F9FF',
    textSecondary: '#BAE6FD',
    textAccent: '#5EEAD4',
    buttonBg: 'linear-gradient(135deg, #0D9488 0%, #38BDF8 100%)',
    buttonText: '#FFFFFF',
    buttonGlow: '0 12px 35px rgba(56, 189, 248, 0.42)',
    heartHex: '#2DD4BF',
    heartEmissiveHex: '#0F766E',
    envelopePaperHex: '#E0F2FE',
    envelopeLiningHex: '#7DD3FC',
    waxSealHex: '#0284C7',
    ribbonHex: '#14B8A6',
    particleColors: ['#5EEAD4', '#7DD3FC', '#F0F9FF'],
  },
  'warm-ivory-gold': {
    id: 'warm-ivory-gold',
    name: 'Golden Heritage',
    description: 'Espresso cocoa, warm amber gold & ivory',
    swatches: ['#23170E', '#F59E0B', '#FEF3C7'],
    bgGradient:
      'radial-gradient(circle at 22% 18%, rgba(245, 158, 11, 0.30) 0%, transparent 46%), radial-gradient(circle at 80% 78%, rgba(217, 119, 6, 0.24) 0%, transparent 48%), radial-gradient(circle at 50% 42%, #472F1B 0%, #26180E 55%, #140C07 100%)',
    bgHex: '#1F140C',
    fogHex: '#26180E',
    cardBg: 'rgba(38, 25, 15, 0.76)',
    cardBorder: 'rgba(252, 211, 77, 0.28)',
    cardGlow: '0 24px 70px -15px rgba(245, 158, 11, 0.25)',
    textPrimary: '#FFFBEB',
    textSecondary: '#FDE68A',
    textAccent: '#FBBF24',
    buttonBg: 'linear-gradient(135deg, #B45309 0%, #F59E0B 100%)',
    buttonText: '#FFFFFF',
    buttonGlow: '0 12px 35px rgba(245, 158, 11, 0.40)',
    heartHex: '#FBBF24',
    heartEmissiveHex: '#92400E',
    envelopePaperHex: '#FEF3C7',
    envelopeLiningHex: '#FCD34D',
    waxSealHex: '#92400E',
    ribbonHex: '#D97706',
    particleColors: ['#FCD34D', '#FDE68A', '#FFFBEB'],
  },
  'emerald-forest': {
    id: 'emerald-forest',
    name: 'Emerald Starlight',
    description: 'Deep pine, soft sage & champagne glow',
    swatches: ['#09221A', '#34D399', '#ECFDF5'],
    bgGradient:
      'radial-gradient(circle at 22% 18%, rgba(52, 211, 153, 0.26) 0%, transparent 46%), radial-gradient(circle at 80% 78%, rgba(16, 185, 129, 0.24) 0%, transparent 48%), radial-gradient(circle at 50% 42%, #113F31 0%, #0A251D 55%, #05140F 100%)',
    bgHex: '#09221A',
    fogHex: '#0A251D',
    cardBg: 'rgba(11, 37, 29, 0.76)',
    cardBorder: 'rgba(110, 231, 183, 0.26)',
    cardGlow: '0 24px 70px -15px rgba(52, 211, 153, 0.24)',
    textPrimary: '#ECFDF5',
    textSecondary: '#A7F3D0',
    textAccent: '#6EE7B7',
    buttonBg: 'linear-gradient(135deg, #047857 0%, #10B981 100%)',
    buttonText: '#FFFFFF',
    buttonGlow: '0 12px 35px rgba(16, 185, 129, 0.42)',
    heartHex: '#34D399',
    heartEmissiveHex: '#065F46',
    envelopePaperHex: '#D1FAE5',
    envelopeLiningHex: '#6EE7B7',
    waxSealHex: '#065F46',
    ribbonHex: '#10B981',
    particleColors: ['#6EE7B7', '#A7F3D0', '#FEF3C7'],
  },
};

export interface FontPairing {
  id: FontId;
  name: string;
  subtitle: string;
  bodyFont: string;
  displayFont: string;
}

export const FONTS: Record<FontId, FontPairing> = {
  elegant: {
    id: 'elegant',
    name: 'Elegant',
    subtitle: 'DM Sans + Playfair Display',
    bodyFont: "'DM Sans', system-ui, sans-serif",
    displayFont: "'Playfair Display', Georgia, serif",
  },
  dreamy: {
    id: 'dreamy',
    name: 'Dreamy',
    subtitle: 'Nunito + Cormorant Garamond',
    bodyFont: "'Nunito', system-ui, sans-serif",
    displayFont: "'Cormorant Garamond', Georgia, serif",
  },
  modern: {
    id: 'modern',
    name: 'Modern',
    subtitle: 'Manrope + Fraunces',
    bodyFont: "'Manrope', system-ui, sans-serif",
    displayFont: "'Fraunces', Georgia, serif",
  },
};

export interface TextSizeScale {
  id: TextSizeId;
  label: string;
  heroHeading: string;
  sectionHeading: string;
  bodyText: string;
  timerDigit: string;
}

export const TEXT_SIZES: Record<TextSizeId, TextSizeScale> = {
  small: {
    id: 'small',
    label: 'Small',
    heroHeading: 'clamp(2rem, 4vw, 3.25rem)',
    sectionHeading: 'clamp(1.6rem, 3vw, 2.35rem)',
    bodyText: '0.95rem',
    timerDigit: 'clamp(1.85rem, 4vw, 2.85rem)',
  },
  medium: {
    id: 'medium',
    label: 'Medium',
    heroHeading: 'clamp(2.45rem, 4.8vw, 4rem)',
    sectionHeading: 'clamp(1.85rem, 3.5vw, 2.85rem)',
    bodyText: '1.08rem',
    timerDigit: 'clamp(2.2rem, 4.8vw, 3.4rem)',
  },
  large: {
    id: 'large',
    label: 'Large',
    heroHeading: 'clamp(2.85rem, 5.5vw, 4.65rem)',
    sectionHeading: 'clamp(2.1rem, 4vw, 3.35rem)',
    bodyText: '1.2rem',
    timerDigit: 'clamp(2.5rem, 5.4vw, 3.9rem)',
  },
};

export interface PageDesignSpec {
  id: PageDesignId;
  name: string;
  subtitle: string;
  description: string;
  isLightPaper: boolean;
}

export const PAGE_DESIGNS: Record<PageDesignId, PageDesignSpec> = {
  'romantic-glass': {
    id: 'romantic-glass',
    name: 'Velvet Glow',
    subtitle: 'Floating 3D starlight & depth-zoom scroll story',
    description: 'Deep jewel-toned canvas with centered luminous keepsake cards & ethereal velvet depth transitions.',
    isLightPaper: false,
  },
  'editorial-magazine': {
    id: 'editorial-magazine',
    name: 'Editorial Monograph',
    subtitle: 'Interactive 3D flip-book magazine with page turns',
    description: 'Warm archival paper book spreads with Prev/Next page-flip turns, chapter tabs, and magazine typography.',
    isLightPaper: true,
  },
  'scrapbook-polaroid': {
    id: 'scrapbook-polaroid',
    name: 'Scrapbook Journal',
    subtitle: 'Asymmetric taped collage desk & bouncy paper drop',
    description: 'Staggered parchment pinboard desk with masking tape strips, ruled letter notes, and tactile spring cards.',
    isLightPaper: true,
  },
  'minimal-bento': {
    id: 'minimal-bento',
    name: 'Architectural Bento',
    subtitle: 'Interactive studio dashboard grid with focus stage',
    description: 'Modular dark bento tile grid where tapping any chapter opens an animated studio spotlight view.',
    isLightPaper: false,
  },
  'retro-mixtape': {
    id: 'retro-mixtape',
    name: 'Retro Mixtape Lounge',
    subtitle: 'Playable Side A / B vinyl tracklist & cassette stage',
    description: 'Interactive midnight mixtape console with track switcher, spinning vinyl & cassette slide animations.',
    isLightPaper: false,
  },
};

export interface PageAnimationSpec {
  id: PageAnimationId;
  name: string;
  badge: string;
  description: string;
}

export const PAGE_ANIMATIONS: Record<PageAnimationId, PageAnimationSpec> = {
  auto: {
    id: 'auto',
    name: 'Smart Match (Auto)',
    badge: 'Matches Design',
    description: 'Automatically pairs each Page Design with its own signature transition and chapter animation.',
  },
  'book-flip': {
    id: 'book-flip',
    name: '3D Book Page Flip',
    badge: 'Spine Turn',
    description: 'Realistic 3D perspective page turn from the spine with warm fold shadow.',
  },
  'velvet-zoom': {
    id: 'velvet-zoom',
    name: 'Velvet Depth Zoom',
    badge: 'Soft Bloom',
    description: 'Dreamy camera depth zoom with luminous scale drift and velvet dissolve.',
  },
  'card-peel': {
    id: 'card-peel',
    name: 'Paper Peel & Spring',
    badge: 'Tactile Pop',
    description: 'Playful spring bounce that drops and peels cards naturally onto the desk.',
  },
  'curtain-slide': {
    id: 'curtain-slide',
    name: 'Architectural Curtain Wipe',
    badge: 'Studio Wipe',
    description: 'Precision clipped curtain reveal and geometric slide between sections.',
  },
  'vinyl-spin': {
    id: 'vinyl-spin',
    name: 'Vinyl Spin & Cassette Slide',
    badge: 'Deck Motion',
    description: 'Tilted turntable spin and horizontal deck slide crafted for mixtape tracks.',
  },
};

export function resolvePageAnimation(
  config: Pick<SurpriseConfig, 'pageAnimation' | 'pageDesign'>
): Exclude<PageAnimationId, 'auto'> {
  if (config.pageAnimation && config.pageAnimation !== 'auto') {
    return config.pageAnimation;
  }
  switch (config.pageDesign) {
    case 'editorial-magazine':
      return 'book-flip';
    case 'scrapbook-polaroid':
      return 'card-peel';
    case 'minimal-bento':
      return 'curtain-slide';
    case 'retro-mixtape':
      return 'vinyl-spin';
    case 'romantic-glass':
    default:
      return 'velvet-zoom';
  }
}

export interface AmbientEffectSpec {
  id: AmbientEffectId;
  name: string;
  description: string;
}

export const AMBIENT_EFFECTS: Record<AmbientEffectId, AmbientEffectSpec> = {
  auto: {
    id: 'auto',
    name: 'Smart Match (Auto)',
    description: 'Automatically picks the best animated particles for your chosen page design & occasion.',
  },
  hearts: {
    id: 'hearts',
    name: 'Floating Crystal Hearts',
    description: 'Soft glowing hearts and warm bokeh orbs drifting upward across the screen.',
  },
  fireflies: {
    id: 'fireflies',
    name: 'Golden Fireflies',
    description: 'Warm amber fireflies gently pulsing and wandering through the background.',
  },
  sakura: {
    id: 'sakura',
    name: 'Sakura Rose Petals',
    description: 'Tumbling cherry-blossom and rose petals gliding smoothly across the page.',
  },
  starlight: {
    id: 'starlight',
    name: 'Starlight & Shooting Stars',
    description: 'Twinkling cosmic stardust punctuated by occasional glowing shooting stars.',
  },
  confetti: {
    id: 'confetti',
    name: 'Celebration Ribbons',
    description: 'Festive shimmering metallic streamers and party sparkles floating down.',
  },
  fireworks: {
    id: 'fireworks',
    name: 'Fireworks & Spark Trails',
    description: 'Vibrant night-sky rockets blooming into colorful radial starburst sparks & drifting embers.',
  },
};

export interface WelcomeVisualSpec {
  id: WelcomeVisualId;
  name: string;
  description: string;
}

export const WELCOME_VISUALS: Record<WelcomeVisualId, WelcomeVisualSpec> = {
  auto: {
    id: 'auto',
    name: 'Smart Match (Auto)',
    description: 'Automatically matches Cake, Gift Box, Lantern, Star, or Heart to your relation & occasion.',
  },
  heart: {
    id: 'heart',
    name: '3D Crystal Heart (Dil)',
    description: 'Iridescent glowing heart encased in rose-gold orbital rings.',
  },
  cake: {
    id: 'cake',
    name: '3D Birthday Cake',
    description: 'Frosted two-tier celebration cake with glowing flickering candles.',
  },
  'gift-box': {
    id: 'gift-box',
    name: '3D Satin Gift Box',
    description: 'Wrapped keepsake gift box with metallic ribbon and sculpted bow.',
  },
  lantern: {
    id: 'lantern',
    name: '3D Wish Sky Lantern',
    description: 'Warm glowing sky lantern floating with rising embers.',
  },
  envelope: {
    id: 'envelope',
    name: '3D Wax-Seal Letter',
    description: 'Luxury parchment envelope sealed with wax and golden highlights.',
  },
  'star-trophy': {
    id: 'star-trophy',
    name: '3D Luminous Star',
    description: 'Faceted golden crystal star inside rotating gyroscopic rings.',
  },
  'bestie-vinyl': {
    id: 'bestie-vinyl',
    name: '3D Crowned Bestie Vinyl',
    description: 'Spinning grooved vinyl LP, metallic tonearm & levitating Golden Crown On Top.',
  },
};

export function resolveWelcomeVisual(
  config: Pick<SurpriseConfig, 'welcomeVisual' | 'recipientRelation' | 'occasion' | 'revealStyle' | 'pageDesign'>
): Exclude<WelcomeVisualId, 'auto'> {
  if (config.welcomeVisual && config.welcomeVisual !== 'auto') {
    return config.welcomeVisual;
  }

  if (
    config.revealStyle === 'friendship-vault' ||
    config.recipientRelation === 'friend' ||
    config.occasion === 'friendship' ||
    config.pageDesign === 'retro-mixtape'
  ) {
    return 'bestie-vinyl';
  }
  if (config.revealStyle === 'cake-candles' || config.recipientRelation === 'sister' || config.recipientRelation === 'sibling') {
    return 'cake';
  }
  if (config.revealStyle === 'gift-box' || config.recipientRelation === 'brother') {
    return 'gift-box';
  }
  if (config.occasion === 'birthday') {
    return 'cake';
  }
  if (
    config.revealStyle === 'sky-lanterns' ||
    config.occasion === 'gratitude' ||
    config.recipientRelation === 'father' ||
    config.recipientRelation === 'parents'
  ) {
    return 'lantern';
  }
  if (
    config.revealStyle === 'star-constellation' ||
    config.revealStyle === 'balloon-pop' ||
    config.occasion === 'anniversary' ||
    config.occasion === 'celebration' ||
    config.recipientRelation === 'boyfriend' ||
    config.recipientRelation === 'mother'
  ) {
    return 'star-trophy';
  }
  return 'heart';
}

export interface SurfaceTokens {
  designId: PageDesignId;
  isLightPaper: boolean;
  pageBg: string;
  cardBg: string;
  cardBorder: string;
  cardShadow: string;
  textPrimary: string;
  textSecondary: string;
  textAccent: string;
  subtleSurface: string;
  dividerColor: string;
  radiusClass: string;
}

export function resolveSurfaceTokens(
  config: Pick<SurpriseConfig, 'pageDesign' | 'theme' | 'customColors'>,
  theme: ThemePalette
): SurfaceTokens {
  const designId: PageDesignId = config.pageDesign || 'romantic-glass';

  if (designId === 'editorial-magazine') {
    return {
      designId,
      isLightPaper: true,
      pageBg: '#FAF6F0',
      cardBg: '#FFFFFF',
      cardBorder: '#E5DDD3',
      cardShadow: '0 14px 36px -18px rgba(34, 22, 28, 0.14)',
      textPrimary: '#1F181C',
      textSecondary: '#594C53',
      textAccent: theme.waxSealHex,
      subtleSurface: 'rgba(31, 24, 28, 0.04)',
      dividerColor: 'rgba(31, 24, 28, 0.12)',
      radiusClass: 'rounded-2xl',
    };
  }

  if (designId === 'scrapbook-polaroid') {
    return {
      designId,
      isLightPaper: true,
      pageBg:
        'radial-gradient(rgba(120, 90, 68, 0.14) 1px, transparent 1px), linear-gradient(180deg, #F6EFE6 0%, #EFE5D8 100%)',
      cardBg: '#FFFDF8',
      cardBorder: '#D8C7B4',
      cardShadow: '0 16px 34px -16px rgba(62, 41, 28, 0.18)',
      textPrimary: '#2B1E18',
      textSecondary: '#665147',
      textAccent: theme.waxSealHex,
      subtleSurface: 'rgba(43, 30, 24, 0.045)',
      dividerColor: 'rgba(139, 108, 86, 0.25)',
      radiusClass: 'rounded-xl',
    };
  }

  if (designId === 'minimal-bento') {
    return {
      designId,
      isLightPaper: false,
      pageBg: `radial-gradient(circle at 15% 12%, ${theme.heartEmissiveHex}26 0%, transparent 45%), #0B0E14`,
      cardBg: 'rgba(18, 22, 32, 0.92)',
      cardBorder: 'rgba(255, 255, 255, 0.11)',
      cardShadow: '0 18px 48px -20px rgba(0, 0, 0, 0.6)',
      textPrimary: '#F8FAFC',
      textSecondary: '#CBD5E1',
      textAccent: theme.textAccent,
      subtleSurface: 'rgba(255, 255, 255, 0.05)',
      dividerColor: 'rgba(255, 255, 255, 0.1)',
      radiusClass: 'rounded-2xl',
    };
  }

  if (designId === 'retro-mixtape') {
    return {
      designId,
      isLightPaper: false,
      pageBg: `radial-gradient(circle at 20% 15%, ${theme.heartHex}24 0%, transparent 46%), radial-gradient(circle at 82% 80%, ${theme.ribbonHex}22 0%, transparent 48%), #0A0D16`,
      cardBg: 'rgba(15, 20, 34, 0.92)',
      cardBorder: `${theme.heartHex}40`,
      cardShadow: `0 22px 54px -20px ${theme.heartEmissiveHex}55`,
      textPrimary: '#F8FAFC',
      textSecondary: '#CBD5E1',
      textAccent: theme.textAccent,
      subtleSurface: 'rgba(255, 255, 255, 0.06)',
      dividerColor: `${theme.heartHex}2E`,
      radiusClass: 'rounded-2xl',
    };
  }

  return {
    designId: 'romantic-glass',
    isLightPaper: false,
    pageBg: theme.bgGradient,
    cardBg: theme.cardBg,
    cardBorder: theme.cardBorder,
    cardShadow: theme.cardGlow,
    textPrimary: theme.textPrimary,
    textSecondary: theme.textSecondary,
    textAccent: theme.textAccent,
    subtleSurface: 'rgba(255, 255, 255, 0.06)',
    dividerColor: 'rgba(255, 255, 255, 0.12)',
    radiusClass: 'rounded-3xl',
  };
}

export const DEFAULT_MILESTONES: SurpriseMilestone[] = [
  {
    id: 'm1',
    dateLabel: 'The Beginning',
    title: 'Our First Quiet Moment',
    note: 'When a single conversation turned ordinary hours into something worth keeping forever.',
  },
  {
    id: 'm2',
    dateLabel: 'Little Rituals',
    title: 'Late Night Laughs & Tea',
    note: 'Hours that felt like minutes, and every inside joke that still makes us smile.',
  },
  {
    id: 'm3',
    dateLabel: 'Right Now',
    title: 'Still My Favorite Chapter',
    note: 'Every second on this clock adds another warm memory to our story.',
  },
];

export const DEFAULT_CAPSULES: SurpriseCapsule[] = [
  {
    id: 'cap-1',
    badge: 'Open When',
    prompt: 'Open when you need an instant smile',
    secretNote: 'Remember that you are deeply appreciated more often than words ever say out loud.',
  },
  {
    id: 'cap-2',
    badge: 'Keepsake Voucher',
    prompt: 'Good for one treat on me',
    secretNote: 'Redeem this anytime for your favorite coffee, dessert, or cozy meal — zero excuses!',
  },
  {
    id: 'cap-3',
    badge: 'Honest Note',
    prompt: 'Open on a tiring evening',
    secretNote: 'Take a slow breath. Everything you have been working through matters, and I am always cheering for you.',
  },
];

export const DEFAULT_SECTION_ORDER: StorySectionKey[] = [
  'counter',
  'message',
  'scratchCard',
  'capsules',
  'voiceNote',
  'timeline',
  'photos',
  'finalSurprise',
];

export function resolveSectionOrder(order?: StorySectionKey[]): StorySectionKey[] {
  if (!Array.isArray(order) || order.length === 0) {
    return [...DEFAULT_SECTION_ORDER];
  }
  const seen = new Set<StorySectionKey>();
  const resolved: StorySectionKey[] = [];
  for (const key of order) {
    if (DEFAULT_SECTION_ORDER.includes(key) && !seen.has(key)) {
      seen.add(key);
      resolved.push(key);
    }
  }
  for (const key of DEFAULT_SECTION_ORDER) {
    if (!seen.has(key)) {
      resolved.push(key);
    }
  }
  return resolved;
}

export const DEFAULT_SURPRISE_CONFIG: SurpriseConfig = {
  recipientRelation: 'special',
  pageDesign: 'romantic-glass',
  pageAnimation: 'auto',
  occasion: 'love-letter',
  revealStyle: 'envelope',
  welcomeVisual: 'auto',
  ambientEffect: 'auto',
  galleryStyle: 'polaroid-stack',
  timerMode: 'elapsed',
  startDate: '2026-11-23',
  startTime: '06:52',
  timezone: 'Asia/Kolkata',
  expiresAt: '',
  maxViews: null,
  welcomeHeading: 'Hey, Beautiful! ♡',
  welcomeSubtitle: 'A little surprise, made just for you.',
  enterButtonText: 'Open your surprise',
  timerHeading: 'Our Story Started Here ✨',
  timerSubtitle: 'Every second holds a memory.',
  messageHeading: 'A Little Message For You 💌',
  specialMessage:
    'From that quiet morning when everything softly shifted, every ordinary hour has turned into something worth keeping.\n\nThank you for the warmth in your voice, the calm in your laughter, and every unhurried moment we have shared since.',
  finalButtonText: 'Keep this smile ♡',
  finalNote:
    'No matter how many days pass on this clock, you will always be my favorite chapter. Keep smiling — today and every tomorrow.',
  theme: 'blush-romance',
  font: 'elegant',
  textSize: 'medium',
  sounds: {
    bgMusicVolume: 0.35,
  },
  pages: {
    welcome: true,
    envelope: true,
    counter: true,
    message: true,
    timeline: true,
    scratchCard: true,
    capsules: true,
    voiceNote: true,
    photos: true,
    finalSurprise: true,
  },
  sectionOrder: DEFAULT_SECTION_ORDER,
  milestones: DEFAULT_MILESTONES,
  capsules: DEFAULT_CAPSULES,
  scratchNote: {
    heading: 'A Hidden Keepsake Note',
    coverLabel: 'Scratch gently to reveal a secret note',
    secretText: 'Every day with you is my favorite place to be. Thank you for being endlessly you.',
  },
  secretLock: {
    enabled: false,
    mode: 'pin',
    salt: '',
    hash: '',
    hint: '',
  },
};

export interface OccasionTemplate {
  id: OccasionId;
  name: string;
  tagline: string;
  revealStyle: RevealStyleId;
  galleryStyle: GalleryStyleId;
  pageDesign: PageDesignId;
  theme: ThemeId;
  font: FontId;
  welcomeHeading: string;
  welcomeSubtitle: string;
  enterButtonText: string;
  timerHeading: string;
  timerSubtitle: string;
  messageHeading: string;
  specialMessage: string;
  finalButtonText: string;
  finalNote: string;
  scratchNote: {
    heading: string;
    coverLabel: string;
    secretText: string;
  };
  milestones: SurpriseMilestone[];
  capsules: SurpriseCapsule[];
}

export const OCCASION_TEMPLATES: Record<OccasionId, OccasionTemplate> = {
  'love-letter': {
    id: 'love-letter',
    name: 'Love Letter',
    tagline: 'Wax-seal 3D envelope, warm letter & polaroid deck',
    revealStyle: 'envelope',
    galleryStyle: 'polaroid-stack',
    pageDesign: 'romantic-glass',
    theme: 'blush-romance',
    font: 'elegant',
    welcomeHeading: 'Hey, Beautiful! ♡',
    welcomeSubtitle: 'A little surprise, made just for you.',
    enterButtonText: 'Open your letter',
    timerHeading: 'Our Story Started Here ✨',
    timerSubtitle: 'Every second holds a memory.',
    messageHeading: 'A Little Message For You 💌',
    specialMessage:
      'From that quiet morning when everything softly shifted, every ordinary hour has turned into something worth keeping.\n\nThank you for the warmth in your voice, the calm in your laughter, and every unhurried moment we have shared since.',
    finalButtonText: 'Keep This Close ♡',
    finalNote:
      'No matter how many days pass on this clock, you will always be my favorite chapter. Keep smiling — today and every tomorrow.',
    scratchNote: {
      heading: 'A Secret Whisper',
      coverLabel: 'Scratch the rose foil to reveal',
      secretText: 'You make every ordinary day feel quietly extraordinary.',
    },
    milestones: DEFAULT_MILESTONES,
    capsules: DEFAULT_CAPSULES,
  },
  anniversary: {
    id: 'anniversary',
    name: 'Anniversary',
    tagline: 'Interactive starlight constellation, editorial spread & milestone timeline',
    revealStyle: 'star-constellation',
    galleryStyle: 'carousel',
    pageDesign: 'editorial-magazine',
    theme: 'dreamy-lavender',
    font: 'dreamy',
    welcomeHeading: 'Happy Anniversary ♡',
    welcomeSubtitle: 'Celebrating every moment that brought us here.',
    enterButtonText: 'Relive our story',
    timerHeading: 'Time Since Our Chapter Began ✨',
    timerSubtitle: 'Counting every unforgettable second together.',
    messageHeading: 'Here’s To Us 💌',
    specialMessage:
      'Looking back at every laugh, late-night talk, and quiet walk, I would choose this journey with you all over again.\n\nThank you for making every season softer, brighter, and full of meaning.',
    finalButtonText: 'Keep This Close ♡',
    finalNote:
      'To many more sunrises, quiet memories, and chapters still unwritten together.',
    scratchNote: {
      heading: 'Our Anniversary Promise',
      coverLabel: 'Scratch to reveal our keepsake wish',
      secretText: 'Every year grows brighter because I get to share it with you.',
    },
    milestones: [
      {
        id: 'anniv-1',
        dateLabel: 'Day One',
        title: 'Where Everything Began',
        note: 'The moment a simple hello turned into my favorite story.',
      },
      {
        id: 'anniv-2',
        dateLabel: 'Favorite Memory',
        title: 'Golden Evening Together',
        note: 'Lantern light, effortless laughter, and wishing time would slow down.',
      },
      {
        id: 'anniv-3',
        dateLabel: 'Today & Always',
        title: 'Another Year Closer',
        note: 'Still my favorite person in every room.',
      },
    ],
    capsules: DEFAULT_CAPSULES,
  },
  birthday: {
    id: 'birthday',
    name: 'Birthday Gift',
    tagline: '3D Birthday Cake candle-blow reveal, confetti & party keepsake',
    revealStyle: 'cake-candles',
    galleryStyle: 'polaroid-stack',
    pageDesign: 'scrapbook-polaroid',
    theme: 'peach-glow',
    font: 'modern',
    welcomeHeading: 'Happy Birthday! ✨',
    welcomeSubtitle: 'A special digital gift wrapped with warmth just for you.',
    enterButtonText: 'Unwrap your birthday gift',
    timerHeading: 'Celebrating You Every Second ✨',
    timerSubtitle: 'Grateful for every moment you bring into the world.',
    messageHeading: 'A Birthday Wish For You 🎉',
    specialMessage:
      'Wishing you a year overflowing with calm mornings, genuine laughter, unexpected joy, and everything your heart quietly hopes for.\n\nYou deserve every bit of warmth and celebration today.',
    finalButtonText: 'Make a Wish ♡',
    finalNote:
      'Make a wish, keep smiling bright, and remember how deeply appreciated you are today and always.',
    scratchNote: {
      heading: 'Birthday Mystery Gift',
      coverLabel: 'Scratch to unwrap your hidden treat',
      secretText: 'One special birthday wish redeemed anytime: your favorite dinner and dessert, my treat!',
    },
    milestones: [
      {
        id: 'bday-1',
        dateLabel: 'Chapter One',
        title: 'Your Brightest Energy',
        note: 'You bring warmth and calm into every space you walk into.',
      },
      {
        id: 'bday-2',
        dateLabel: 'Shared Moments',
        title: 'Memories Worth Framing',
        note: 'Every candid smile and spontaneous adventure we have shared.',
      },
      {
        id: 'bday-3',
        dateLabel: 'The Year Ahead',
        title: 'Wishing You Endless Joy',
        note: 'Here is to dreams unfolding gently all year long.',
      },
    ],
    capsules: [
      {
        id: 'bday-c1',
        badge: 'Birthday Voucher',
        prompt: 'Good for 1 Birthday Dinner',
        secretNote: 'Pick any spot you love this week — dessert is mandatory and completely on me!',
      },
      {
        id: 'bday-c2',
        badge: 'Open When',
        prompt: 'Open on your birthday night',
        secretNote: 'I hope today felt half as bright as you make the lives of everyone around you.',
      },
      {
        id: 'bday-c3',
        badge: 'Year Ahead Wish',
        prompt: 'A quiet promise for this new year',
        secretNote: 'Whatever new plans you chase this year, count me in your corner every step of the way.',
      },
    ],
  },
  friendship: {
    id: 'friendship',
    name: 'Bhaichara & Friendship Pack',
    tagline: '3D Crowned Vinyl, 3D Fist-Bump Vault & Fireworks, Retro Mixtape & vouchers',
    revealStyle: 'friendship-vault',
    galleryStyle: 'polaroid-stack',
    pageDesign: 'retro-mixtape',
    theme: 'moonlit-ocean',
    font: 'modern',
    welcomeHeading: 'Bhaichara On Top! 🤜🤛',
    welcomeSubtitle: 'Day-one loyalty, endless late-night chaos, and always standing solid no matter what.',
    enterButtonText: 'Drop the Fist-Bump',
    timerHeading: 'Time Since Bhaichara Locked In 👑',
    timerSubtitle: 'Every hangout turned into a core memory.',
    messageHeading: 'To My Real One, Always 🤝',
    specialMessage:
      'Rarely do you meet someone who understands half a sentence, backs you up without asking twice, and laughs at the worst jokes.\n\nNo matter what changes, real ones stay real. Bhaichara always on top!',
    finalButtonText: 'Bhaichara On Top 👑',
    finalNote:
      'No matter where life gets busy, you always have a front-row seat in my corner. Real brotherhood stays on top forever!',
    scratchNote: {
      heading: 'Bhaichara Secret Pass',
      coverLabel: 'Scratch to reveal your friend perk',
      secretText: 'Redeem anytime: 1 emergency chai/coffee run + zero-judgment rant session!',
    },
    milestones: [
      {
        id: 'fr-1',
        dateLabel: 'Day One',
        title: 'How We Clicked Instantly',
        note: 'Started with casual small talk and somehow never ran out of things to say.',
      },
      {
        id: 'fr-2',
        dateLabel: 'Peak Chaos',
        title: 'Unplanned Plans That Worked',
        note: 'Every last-minute hangout that became our favorite story to retell.',
      },
      {
        id: 'fr-3',
        dateLabel: 'Always',
        title: 'No Matter What Happens',
        note: 'One text away whenever either of us needs backup or a laugh.',
      },
    ],
    capsules: [
      {
        id: 'fr-c1',
        badge: 'Friend Pass',
        prompt: 'Good for 1 Late-Night Snack Run',
        secretNote: 'Name the place and time — snacks, music, and long drives are on me.',
      },
      {
        id: 'fr-c2',
        badge: 'Open When',
        prompt: 'Open when you doubt yourself',
        secretNote: 'You are ten times stronger, funnier, and more capable than you give yourself credit for.',
      },
      {
        id: 'fr-c3',
        badge: 'Appreciation',
        prompt: 'Something I rarely say out loud',
        secretNote: 'Life genuinely feels lighter and better simply because you are in it as my friend.',
      },
    ],
  },
  gratitude: {
    id: 'gratitude',
    name: 'Parents & Family',
    tagline: 'Sky lanterns wish release, editorial heritage design & heartfelt tribute',
    revealStyle: 'sky-lanterns',
    galleryStyle: 'carousel',
    pageDesign: 'editorial-magazine',
    theme: 'warm-ivory-gold',
    font: 'elegant',
    welcomeHeading: 'With All My Gratitude 💛',
    welcomeSubtitle: 'A quiet thank-you for every sacrifice, prayer, and steady hand.',
    enterButtonText: 'Light a wish lantern',
    timerHeading: 'Every Moment Held With Love ✨',
    timerSubtitle: 'Forever thankful for the foundation you built for me.',
    messageHeading: 'Thank You For Everything 🌿',
    specialMessage:
      'I do not say it nearly enough, but everything good in my life carries pieces of your patience, kindness, and quiet sacrifices.\n\nThank you for believing in me, guiding me gently, and always making home feel safe.',
    finalButtonText: 'Always Grateful 💛',
    finalNote:
      'Wishing you endless health, peace, and warm evenings filled with laughter. Love you always.',
    scratchNote: {
      heading: 'A Family Promise',
      coverLabel: 'Scratch softly to uncover a heartfelt note',
      secretText: 'No matter how grown-up life gets, making you proud and seeing you smile remains my biggest joy.',
    },
    milestones: [
      {
        id: 'par-1',
        dateLabel: 'Roots',
        title: 'The Quiet Sacrifices',
        note: 'All the invisible hard work you put in so our path could be softer.',
      },
      {
        id: 'par-2',
        dateLabel: 'Lessons',
        title: 'Values That Stay With Me',
        note: 'Kindness, resilience, and dignity taught by how you lived every day.',
      },
      {
        id: 'par-3',
        dateLabel: 'Today & Forever',
        title: 'Always My Safe Haven',
        note: 'Grateful for every phone call, shared meal, and blessing.',
      },
    ],
    capsules: [
      {
        id: 'par-c1',
        badge: 'Family Treat',
        prompt: 'Good for a Sunday Family Dinner',
        secretNote: 'My treat this weekend — no chores, no cooking, just good food and conversation.',
      },
      {
        id: 'par-c2',
        badge: 'Gratitude Note',
        prompt: 'A thank-you from the heart',
        secretNote: 'Thank you for every early morning and late night you gave without asking anything in return.',
      },
      {
        id: 'par-c3',
        badge: 'Warm Wish',
        prompt: 'My prayer for your days ahead',
        secretNote: 'May every year ahead bring you calm mornings, good health, and every happiness you gave me.',
      },
    ],
  },
  celebration: {
    id: 'celebration',
    name: 'Sky Lantern Celebration',
    tagline: 'Interactive 3D sky lanterns, modern bento grid & celebration vouchers',
    revealStyle: 'sky-lanterns',
    galleryStyle: 'polaroid-stack',
    pageDesign: 'minimal-bento',
    theme: 'emerald-forest',
    font: 'modern',
    welcomeHeading: 'Here’s To Your Big Moment! ✨',
    welcomeSubtitle: 'Celebrating your win, your journey, and everything ahead.',
    enterButtonText: 'Release celebration lanterns',
    timerHeading: 'Moments Leading To Today ✨',
    timerSubtitle: 'Every late night and small step added up.',
    messageHeading: 'So Proud Of You 🌟',
    specialMessage:
      'Watching your consistency, patience, and heart bring you to this milestone has been inspiring.\n\nTake a moment to pause and soak in how far you have come — you earned every bit of this celebration.',
    finalButtonText: 'Celebrate This Win ✨',
    finalNote:
      'The best chapters are only getting started. Keep shining!',
    scratchNote: {
      heading: 'Celebration Bonus',
      coverLabel: 'Scratch to reveal your celebration reward',
      secretText: 'Celebration dinner + your choice of outing is officially unlocked!',
    },
    milestones: DEFAULT_MILESTONES,
    capsules: DEFAULT_CAPSULES,
  },
};

export interface RecipientPreset {
  id: RecipientRelationId;
  label: string;
  shortTag: string;
  description: string;
  occasion: OccasionId;
  pageDesign: PageDesignId;
  revealStyle: RevealStyleId;
  ambientEffect: AmbientEffectId;
  galleryStyle: GalleryStyleId;
  theme: ThemeId;
  font: FontId;
  welcomeHeading: string;
  welcomeSubtitle: string;
  enterButtonText: string;
  timerHeading: string;
  timerSubtitle: string;
  messageHeading: string;
  specialMessage: string;
  finalButtonText: string;
  finalNote: string;
  scratchNote: {
    heading: string;
    coverLabel: string;
    secretText: string;
  };
  milestones: SurpriseMilestone[];
  capsules: SurpriseCapsule[];
}

export const RECIPIENT_PRESETS: Record<RecipientRelationId, RecipientPreset> = {
  brother: {
    id: 'brother',
    label: 'Brother (Bhai)',
    shortTag: '3D Gift Box · Bento · Confetti',
    description: 'Sleek dark bento grid, 3D gift box unwrap, celebratory ribbons & brotherhood notes.',
    occasion: 'birthday',
    pageDesign: 'minimal-bento',
    revealStyle: 'gift-box',
    ambientEffect: 'confetti',
    galleryStyle: 'polaroid-stack',
    theme: 'moonlit-ocean',
    font: 'modern',
    welcomeHeading: 'Hey Brother! 🌟',
    welcomeSubtitle: 'For my day-one teammate, troublemaker, and steady backup.',
    enterButtonText: 'Unwrap your surprise',
    timerHeading: 'Years Of Brotherhood & Laughs ✨',
    timerSubtitle: 'Wouldn’t trade our memories for anything.',
    messageHeading: 'Always Proud Of You, Bhai 🤝',
    specialMessage:
      'We do not always say the serious stuff out loud, so here it is: having you as my brother is one of my biggest blessings.\n\nWhether it is backing me up quietly or laughing over nothing, thank you for always being solid and real.',
    finalButtonText: 'Bro Code Forever 🤝',
    finalNote: 'No matter where life takes us, I have always got your back. Keep winning, brother!',
    scratchNote: {
      heading: 'Brotherhood Pass',
      coverLabel: 'Scratch to unlock your Bhai treat',
      secretText: 'Redeem anytime: one dinner or late-night food run completely on me!',
    },
    milestones: [
      {
        id: 'bro-1',
        dateLabel: 'Day One',
        title: 'Growing Up Side By Side',
        note: 'From silly arguments over small things to always looking out for each other.',
      },
      {
        id: 'bro-2',
        dateLabel: 'Real Support',
        title: 'Quiet Backup When It Mattered',
        note: 'Knowing you are one call away makes every tough day easier.',
      },
      {
        id: 'bro-3',
        dateLabel: 'Ahead',
        title: 'Cheering For Every Win',
        note: 'Proud of who you are becoming and everything you are building next.',
      },
    ],
    capsules: [
      {
        id: 'bro-c1',
        badge: 'Bhai Treat',
        prompt: 'Good for 1 Dinner / Coffee Run',
        secretNote: 'Send a screenshot whenever you want — food and dessert are officially on me.',
      },
      {
        id: 'bro-c2',
        badge: 'Real Talk',
        prompt: 'Open when work or life feels heavy',
        secretNote: 'You are stronger and more capable than you realize. Take a breath — I am proud of you.',
      },
      {
        id: 'bro-c3',
        badge: 'Always',
        prompt: 'A quiet brotherhood promise',
        secretNote: 'No matter how busy days get, you will always have me in your corner.',
      },
    ],
  },
  sister: {
    id: 'sister',
    label: 'Sister (Behan)',
    shortTag: '3D Cake & Candles · Scrapbook · Sakura',
    description: 'Warm kraft scrapbook, 3D cake candle-blow reveal, falling sakura petals & sibling notes.',
    occasion: 'birthday',
    pageDesign: 'scrapbook-polaroid',
    revealStyle: 'cake-candles',
    ambientEffect: 'sakura',
    galleryStyle: 'polaroid-stack',
    theme: 'peach-glow',
    font: 'dreamy',
    welcomeHeading: 'Hey Best Sister! ✨',
    welcomeSubtitle: 'Half chaos, half best friend, 100% the brightest part of family.',
    enterButtonText: 'Make a wish & blow candles',
    timerHeading: 'Years Of Memories Together ✨',
    timerSubtitle: 'Every memory with you feels warmer.',
    messageHeading: 'So Grateful For You 💛',
    specialMessage:
      'Thank you for every piece of honest advice, every inside joke, and every moment you made home feel lighter.\n\nNo matter how grown-up we get, you will always be one of my favorite people in the world.',
    finalButtonText: 'Keep Shining ✨',
    finalNote: 'Wishing you endless joy, calm mornings, and everything your heart hopes for!',
    scratchNote: {
      heading: 'Sister Peace Treaty',
      coverLabel: 'Scratch for your official sister perk',
      secretText: 'Redeem anytime: zero teasing for a week + your favorite dessert treat!',
    },
    milestones: OCCASION_TEMPLATES.birthday.milestones,
    capsules: [
      {
        id: 'sis-c1',
        badge: 'Sister Pass',
        prompt: 'Good for 1 Dessert / Coffee Date',
        secretNote: 'Pick your favorite cafe anytime this month — my treat!',
      },
      {
        id: 'sis-c2',
        badge: 'Honest Note',
        prompt: 'What I admire most about you',
        secretNote: 'Your kindness, strength, and warmth inspire everyone around you.',
      },
      {
        id: 'sis-c3',
        badge: 'Always',
        prompt: 'Open when you need backup',
        secretNote: 'One message is all it takes — I will always show up for you.',
      },
    ],
  },
  father: {
    id: 'father',
    label: 'Father (Papa)',
    shortTag: 'Sky Lanterns · Editorial · Fireflies',
    description: 'Archival heritage editorial paper, glowing sky lanterns, golden fireflies & tribute to Dad.',
    occasion: 'gratitude',
    pageDesign: 'editorial-magazine',
    revealStyle: 'sky-lanterns',
    ambientEffect: 'fireflies',
    galleryStyle: 'carousel',
    theme: 'warm-ivory-gold',
    font: 'elegant',
    welcomeHeading: 'With Deepest Respect, Papa 💛',
    welcomeSubtitle: 'Thank you for every quiet sacrifice, steady hand, and lesson in strength.',
    enterButtonText: 'Light a gratitude lantern',
    timerHeading: 'Every Moment Held In Gratitude ✨',
    timerSubtitle: 'Forever thankful for the foundation you built for me.',
    messageHeading: 'Thank You For Everything, Dad 🌿',
    specialMessage:
      'You rarely ask for credit, yet almost everything good and steady in my life rests on the hard work and patience you gave quietly every day.\n\nThank you for teaching me courage, honesty, and how to stand tall with kindness.',
    finalButtonText: 'Always Grateful 💛',
    finalNote: 'Wishing you long health, peaceful evenings, and endless pride in all you have built.',
    scratchNote: {
      heading: 'A Son/Daughter’s Promise',
      coverLabel: 'Scratch gently to read a tribute note',
      secretText: 'Making you proud and seeing you smile in peace remains my highest goal.',
    },
    milestones: [
      {
        id: 'dad-1',
        dateLabel: 'Strength',
        title: 'The Quiet Sacrifices',
        note: 'All the early mornings and long days you gave so we could dream freely.',
      },
      {
        id: 'dad-2',
        dateLabel: 'Guidance',
        title: 'Lessons By Example',
        note: 'You taught dignity, patience, and integrity simply by how you lived.',
      },
      {
        id: 'dad-3',
        dateLabel: 'Always',
        title: 'Forever My Hero',
        note: 'Grateful every single day to have your guidance and blessing.',
      },
    ],
    capsules: [
      {
        id: 'dad-c1',
        badge: 'Family Treat',
        prompt: 'Good for Your Favorite Outing / Meal',
        secretNote: 'Pick any restaurant or quiet Sunday plan — everything is on me.',
      },
      {
        id: 'dad-c2',
        badge: 'Gratitude',
        prompt: 'Thank you for what you taught me',
        secretNote: 'Every time I stay calm under pressure, it is because I watched you do it first.',
      },
      {
        id: 'dad-c3',
        badge: 'Prayer',
        prompt: 'My wish for your days ahead',
        secretNote: 'May your days be filled with ease, good health, and joyful mornings.',
      },
    ],
  },
  mother: {
    id: 'mother',
    label: 'Mother (Maa)',
    shortTag: 'Star Constellation · Editorial · Sakura',
    description: 'Interactive starlight constellation, archival monograph paper, falling sakura petals & love for Mom.',
    occasion: 'gratitude',
    pageDesign: 'editorial-magazine',
    revealStyle: 'star-constellation',
    ambientEffect: 'sakura',
    galleryStyle: 'carousel',
    theme: 'dreamy-lavender',
    font: 'dreamy',
    welcomeHeading: 'For Everything You Are, Maa 💐',
    welcomeSubtitle: 'Home is wherever your warmth, prayers, and gentle smile live.',
    enterButtonText: 'Connect the stars for Maa',
    timerHeading: 'Guided By Your Love ✨',
    timerSubtitle: 'Thankful for every caring moment you gave selflessly.',
    messageHeading: 'From My Heart To You, Mom 💌',
    specialMessage:
      'There is no way to measure how many quiet prayers, late nights, and warm meals you poured into making life gentler for me.\n\nThank you for understanding what I never even knew how to put into words, and for loving me endlessly.',
    finalButtonText: 'Love You Always, Maa ♡',
    finalNote: 'May every blessing you prayed for others return to you with peace, health, and joy.',
    scratchNote: {
      heading: 'A Heartfelt Thank You',
      coverLabel: 'Scratch gently to reveal your note',
      secretText: 'Everything warm and gentle in my heart comes directly from you, Maa.',
    },
    milestones: OCCASION_TEMPLATES.gratitude.milestones,
    capsules: OCCASION_TEMPLATES.gratitude.capsules,
  },
  parents: {
    id: 'parents',
    label: 'Parents (Mom & Dad)',
    shortTag: 'Sky Lanterns · Editorial · Fireflies',
    description: 'Warm archival heritage paper, sky lantern wishes, golden fireflies & deep gratitude.',
    occasion: 'gratitude',
    pageDesign: 'editorial-magazine',
    revealStyle: 'sky-lanterns',
    ambientEffect: 'fireflies',
    galleryStyle: 'carousel',
    theme: 'warm-ivory-gold',
    font: 'elegant',
    welcomeHeading: OCCASION_TEMPLATES.gratitude.welcomeHeading,
    welcomeSubtitle: OCCASION_TEMPLATES.gratitude.welcomeSubtitle,
    enterButtonText: OCCASION_TEMPLATES.gratitude.enterButtonText,
    timerHeading: OCCASION_TEMPLATES.gratitude.timerHeading,
    timerSubtitle: OCCASION_TEMPLATES.gratitude.timerSubtitle,
    messageHeading: OCCASION_TEMPLATES.gratitude.messageHeading,
    specialMessage: OCCASION_TEMPLATES.gratitude.specialMessage,
    finalButtonText: OCCASION_TEMPLATES.gratitude.finalButtonText,
    finalNote: OCCASION_TEMPLATES.gratitude.finalNote,
    scratchNote: OCCASION_TEMPLATES.gratitude.scratchNote,
    milestones: OCCASION_TEMPLATES.gratitude.milestones,
    capsules: OCCASION_TEMPLATES.gratitude.capsules,
  },
  friend: {
    id: 'friend',
    label: 'Friend / Bhaichara',
    shortTag: '3D Fist-Bump & Crown · Mixtape · Fireworks',
    description: '3D Crowned spinning vinyl, Brotherhood Fist-Bump 3D vault with shockwave & fireworks, Retro Mixtape & vouchers.',
    occasion: 'friendship',
    pageDesign: 'retro-mixtape',
    revealStyle: 'friendship-vault',
    ambientEffect: 'fireworks',
    galleryStyle: 'polaroid-stack',
    theme: 'emerald-forest',
    font: 'modern',
    welcomeHeading: OCCASION_TEMPLATES.friendship.welcomeHeading,
    welcomeSubtitle: OCCASION_TEMPLATES.friendship.welcomeSubtitle,
    enterButtonText: 'Drop the Bhaichara Vault',
    timerHeading: OCCASION_TEMPLATES.friendship.timerHeading,
    timerSubtitle: OCCASION_TEMPLATES.friendship.timerSubtitle,
    messageHeading: OCCASION_TEMPLATES.friendship.messageHeading,
    specialMessage: OCCASION_TEMPLATES.friendship.specialMessage,
    finalButtonText: OCCASION_TEMPLATES.friendship.finalButtonText,
    finalNote: OCCASION_TEMPLATES.friendship.finalNote,
    scratchNote: OCCASION_TEMPLATES.friendship.scratchNote,
    milestones: OCCASION_TEMPLATES.friendship.milestones,
    capsules: OCCASION_TEMPLATES.friendship.capsules,
  },
  girlfriend: {
    id: 'girlfriend',
    label: 'Girlfriend (GF)',
    shortTag: '3D Wax-Seal Envelope · Velvet · Hearts',
    description: 'Soft romantic copy, 3D wax-seal envelope, floating hearts & love notes.',
    occasion: 'love-letter',
    pageDesign: 'romantic-glass',
    revealStyle: 'envelope',
    ambientEffect: 'hearts',
    galleryStyle: 'polaroid-stack',
    theme: 'blush-romance',
    font: 'elegant',
    welcomeHeading: 'Hey, Gorgeous ♡',
    welcomeSubtitle: 'Every little detail here was crafted thinking of your smile.',
    enterButtonText: 'Open your love letter',
    timerHeading: 'Every Second With You ✨',
    timerSubtitle: 'Still my favorite person in every room.',
    messageHeading: 'For My Favorite Girl 💌',
    specialMessage:
      'You have a way of making ordinary evenings feel soft, safe, and unforgettable.\n\nThank you for every warm laugh, gentle look, and little memory we keep collecting together.',
    finalButtonText: 'Always Yours ♡',
    finalNote: 'No matter how busy the world gets, my favorite place is always right next to you.',
    scratchNote: OCCASION_TEMPLATES['love-letter'].scratchNote,
    milestones: DEFAULT_MILESTONES,
    capsules: [
      {
        id: 'gf-1',
        badge: 'Open When',
        prompt: 'Open when you miss me',
        secretNote: 'Close your eyes for three seconds — I am probably already thinking about you right now.',
      },
      {
        id: 'gf-2',
        badge: 'Date Voucher',
        prompt: 'Good for 1 Cozy Date Night',
        secretNote: 'You pick the outfit, the playlist, and the dessert spot — everything else is on me.',
      },
      {
        id: 'gf-3',
        badge: 'Little Truth',
        prompt: 'One thing I adore about you',
        secretNote: 'Even on quiet days, your smile changes the entire mood of my day.',
      },
    ],
  },
  boyfriend: {
    id: 'boyfriend',
    label: 'Boyfriend (BF)',
    shortTag: 'Star Constellation · Bento · Starlight',
    description: 'Sleek architectural bento grid, starlight constellation, shooting stars & loyal notes.',
    occasion: 'anniversary',
    pageDesign: 'minimal-bento',
    revealStyle: 'star-constellation',
    ambientEffect: 'starlight',
    galleryStyle: 'polaroid-stack',
    theme: 'moonlit-ocean',
    font: 'modern',
    welcomeHeading: 'Hey Handsome ✨',
    welcomeSubtitle: 'A custom keepsake built just for you — connect our stars.',
    enterButtonText: 'Open your surprise',
    timerHeading: 'Our Journey On The Clock ✨',
    timerSubtitle: 'Every day stronger, calmer, and better with you.',
    messageHeading: 'To My Favorite Person 💙',
    specialMessage:
      'Thank you for being steady when things get noisy, for making me laugh effortlessly, and for caring in ways both big and small.\n\nYou mean more to me than words ever manage to catch.',
    finalButtonText: 'Keep This Close 💙',
    finalNote: 'Always proud of you, always cheering for you, and always grateful we found each other.',
    scratchNote: {
      heading: 'Secret Keepsake Note',
      coverLabel: 'Scratch the foil to unlock your surprise',
      secretText: 'Redeem anytime: movie night + your favorite food + zero complaints from me!',
    },
    milestones: OCCASION_TEMPLATES.anniversary.milestones,
    capsules: [
      {
        id: 'bf-1',
        badge: 'Date Pass',
        prompt: 'Good for 1 Favorite Meal',
        secretNote: 'Name the dish or restaurant — dinner and dessert are officially on me this week.',
      },
      {
        id: 'bf-2',
        badge: 'Open When',
        prompt: 'Open after a long day',
        secretNote: 'You carry so much with quiet strength. Proud of you every single day.',
      },
      {
        id: 'bf-3',
        badge: 'Reminder',
        prompt: 'Whenever you need a reminder',
        secretNote: 'Out of everywhere I could be, being in your corner is always my favorite choice.',
      },
    ],
  },
  sibling: {
    id: 'sibling',
    label: 'Sibling (General)',
    shortTag: '3D Birthday Cake · Scrapbook · Confetti',
    description: 'Fun throwback energy, 3D candle-blow celebration, sibling roast & honest appreciation.',
    occasion: 'birthday',
    pageDesign: 'scrapbook-polaroid',
    revealStyle: 'cake-candles',
    ambientEffect: 'confetti',
    galleryStyle: 'polaroid-stack',
    theme: 'emerald-forest',
    font: 'modern',
    welcomeHeading: 'Hey Partner-in-Crime! ✨',
    welcomeSubtitle: 'We grew up arguing over everything — still grateful it was with you.',
    enterButtonText: 'Make a wish & blow candles',
    timerHeading: 'Years Of Chaos & Memories ✨',
    timerSubtitle: 'Wouldn’t trade our childhood stories for anything.',
    messageHeading: 'Low-Key Proud Of You 🌟',
    specialMessage:
      'I rarely admit it to your face, so read this carefully: having you as my sibling is one of the best parts of my life.\n\nThrough every silly fight and serious turning point, thank you for always having my back.',
    finalButtonText: 'Always Got Your Back 🤝',
    finalNote: 'No matter how old we get, you are always stuck with me cheering you on!',
    scratchNote: {
      heading: 'Sibling Peace Treaty',
      coverLabel: 'Scratch for your official sibling perk',
      secretText: 'Redeem once: zero chores + your choice of takeout tonight, my treat!',
    },
    milestones: [
      {
        id: 'sib-1',
        dateLabel: 'Childhood',
        title: 'Same Roof, Endless Stories',
        note: 'From fighting over remotes to sharing secret midnight snacks.',
      },
      {
        id: 'sib-2',
        dateLabel: 'Growing Up',
        title: 'Turned Into Real Friends',
        note: 'Somewhere along the way, we became each other’s best advisor.',
      },
      {
        id: 'sib-3',
        dateLabel: 'Always',
        title: 'Family First',
        note: 'One call away whenever you need backup.',
      },
    ],
    capsules: [
      {
        id: 'sib-c1',
        badge: 'Sibling Pass',
        prompt: 'Good for 1 Snack / Coffee Treat',
        secretNote: 'Valid anytime — just send this screenshot when you want your treat!',
      },
      {
        id: 'sib-c2',
        badge: 'Honest Truth',
        prompt: 'What I never say out loud',
        secretNote: 'I genuinely admire how hard you work and how kind you stay.',
      },
    ],
  },
  special: {
    id: 'special',
    label: 'Someone Special',
    shortTag: '3D Envelope · Velvet Glow · Hearts',
    description: 'Versatile romantic or celebratory layout tailored for any cherished person.',
    occasion: 'love-letter',
    pageDesign: 'romantic-glass',
    revealStyle: 'envelope',
    ambientEffect: 'hearts',
    galleryStyle: 'polaroid-stack',
    theme: 'dreamy-lavender',
    font: 'dreamy',
    welcomeHeading: DEFAULT_SURPRISE_CONFIG.welcomeHeading,
    welcomeSubtitle: DEFAULT_SURPRISE_CONFIG.welcomeSubtitle,
    enterButtonText: DEFAULT_SURPRISE_CONFIG.enterButtonText,
    timerHeading: DEFAULT_SURPRISE_CONFIG.timerHeading,
    timerSubtitle: DEFAULT_SURPRISE_CONFIG.timerSubtitle,
    messageHeading: DEFAULT_SURPRISE_CONFIG.messageHeading,
    specialMessage: DEFAULT_SURPRISE_CONFIG.specialMessage,
    finalButtonText: DEFAULT_SURPRISE_CONFIG.finalButtonText,
    finalNote: DEFAULT_SURPRISE_CONFIG.finalNote,
    scratchNote: DEFAULT_SURPRISE_CONFIG.scratchNote,
    milestones: DEFAULT_MILESTONES,
    capsules: DEFAULT_CAPSULES,
  },
};

function hexToRgb(hex: string): [number, number, number] | null {
  const clean = hex.trim().replace(/^#/, '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return [r, g, b];
}

function darkenHex(hex: string, factor: number): string {
  const rgb = hexToRgb(hex);
  if (!rgb) return hex;
  const [r, g, b] = rgb.map((c) => Math.max(0, Math.min(255, Math.round(c * factor))));
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

export function resolveThemePalette(config: SurpriseConfig): ThemePalette {
  const base = THEMES[config.theme] || THEMES['blush-romance'];
  const customAccent = config.customColors?.accentHex;
  const customBg = config.customColors?.bgHex;

  const accentRgb = customAccent ? hexToRgb(customAccent) : null;
  const bgRgb = customBg ? hexToRgb(customBg) : null;

  if (!accentRgb && !bgRgb) return base;

  const accentHex = accentRgb && customAccent ? customAccent : base.heartHex;
  const accentDark = darkenHex(accentHex, 0.58);
  const [ar, ag, ab] = accentRgb ?? hexToRgb(base.heartHex) ?? [244, 114, 182];

  const effectiveBgHex = bgRgb && customBg ? customBg : base.bgHex;
  const bgDark = darkenHex(effectiveBgHex, 0.52);
  const bgMid = darkenHex(effectiveBgHex, 0.88);
  const [br, bg, bb] = bgRgb ?? hexToRgb(base.bgHex) ?? [40, 14, 30];

  return {
    ...base,
    bgHex: effectiveBgHex,
    fogHex: effectiveBgHex,
    bgGradient: `radial-gradient(circle at 20% 18%, rgba(${ar}, ${ag}, ${ab}, 0.34) 0%, transparent 46%), radial-gradient(circle at 82% 78%, rgba(${ar}, ${ag}, ${ab}, 0.24) 0%, transparent 48%), radial-gradient(circle at 50% 42%, ${effectiveBgHex} 0%, ${bgMid} 55%, ${bgDark} 100%)`,
    cardBg: `rgba(${Math.min(255, br + 12)}, ${Math.min(255, bg + 6)}, ${Math.min(255, bb + 12)}, 0.74)`,
    cardBorder: `rgba(${ar}, ${ag}, ${ab}, 0.32)`,
    cardGlow: `0 24px 70px -15px rgba(${ar}, ${ag}, ${ab}, 0.3)`,
    textAccent: accentHex,
    buttonBg: `linear-gradient(135deg, ${accentDark} 0%, ${accentHex} 100%)`,
    buttonGlow: `0 12px 35px rgba(${ar}, ${ag}, ${ab}, 0.45)`,
    heartHex: accentHex,
    heartEmissiveHex: accentDark,
    waxSealHex: accentDark,
    ribbonHex: accentHex,
    particleColors: [accentHex, base.particleColors[1], base.particleColors[2]],
  };
}

export const DEFAULT_DEMO_PHOTOS = [
  {
    id: 'demo-1',
    url: '/src/assets/images/memory_sunset_walk_1795919792810.jpg',
    caption: 'Golden hour by the water — the quiet walk we never wanted to end.',
    displayOrder: 0,
  },
  {
    id: 'demo-2',
    url: '/src/assets/images/memory_lantern_evening_1795919793764.jpg',
    caption: 'Warm tea, lantern glow, and hours that felt like minutes.',
    displayOrder: 1,
  },
  {
    id: 'demo-3',
    url: '/src/assets/images/memory_botanical_rain_1795919793518.jpg',
    caption: 'Peonies after the soft morning rain inside the glasshouse.',
    displayOrder: 2,
  },
  {
    id: 'demo-4',
    url: '/src/assets/images/memory_starlight_picnic_1795919794365.jpg',
    caption: 'Under a sky full of quiet stars, wishing time would slow down.',
    displayOrder: 3,
  },
];
