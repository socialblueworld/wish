export type ThemeId =
  | 'blush-romance'
  | 'dreamy-lavender'
  | 'peach-glow'
  | 'moonlit-ocean'
  | 'warm-ivory-gold'
  | 'emerald-forest';

export type FontId = 'elegant' | 'dreamy' | 'modern';

export type TextSizeId = 'small' | 'medium' | 'large';

export type TimerModeId = 'elapsed' | 'countdown';

export type OccasionId =
  | 'love-letter'
  | 'anniversary'
  | 'birthday'
  | 'friendship'
  | 'gratitude'
  | 'celebration';

export type RecipientRelationId =
  | 'brother'
  | 'sister'
  | 'father'
  | 'mother'
  | 'parents'
  | 'friend'
  | 'girlfriend'
  | 'boyfriend'
  | 'sibling'
  | 'special';

export type PageDesignId =
  | 'romantic-glass'
  | 'editorial-magazine'
  | 'scrapbook-polaroid'
  | 'minimal-bento'
  | 'retro-mixtape';

export type PageAnimationId =
  | 'auto'
  | 'book-flip'
  | 'velvet-zoom'
  | 'card-peel'
  | 'curtain-slide'
  | 'vinyl-spin';

export type RevealStyleId =
  | 'envelope'
  | 'gift-box'
  | 'sky-lanterns'
  | 'balloon-pop'
  | 'cake-candles'
  | 'star-constellation'
  | 'friendship-vault';

export type WelcomeVisualId =
  | 'auto'
  | 'heart'
  | 'cake'
  | 'gift-box'
  | 'lantern'
  | 'envelope'
  | 'star-trophy'
  | 'bestie-vinyl';

export type AmbientEffectId =
  | 'auto'
  | 'hearts'
  | 'fireflies'
  | 'sakura'
  | 'starlight'
  | 'confetti'
  | 'fireworks';

export type GalleryStyleId = 'carousel' | 'polaroid-stack';

export type SoundSlot =
  | 'enterSurprise'
  | 'envelopeOpen'
  | 'giftOpen'
  | 'lanternLight'
  | 'balloonPop'
  | 'candleBlow'
  | 'starConnect'
  | 'friendFireworks'
  | 'teddyReveal'
  | 'photoMemory'
  | 'finalSurprise'
  | 'keepSmile';

export interface SurprisePhoto {
  id: string;
  url: string;
  caption: string;
  displayOrder: number;
}

export interface SurpriseMilestone {
  id: string;
  dateLabel: string;
  title: string;
  note: string;
}

export interface SurpriseCapsule {
  id: string;
  badge: string;
  prompt: string;
  secretNote: string;
}

export interface ScratchNoteConfig {
  heading: string;
  coverLabel: string;
  secretText: string;
}

export interface SecretLockConfig {
  enabled: boolean;
  mode: 'pin' | 'date';
  salt: string;
  hash: string;
  hint?: string;
}

export interface SurpriseSounds {
  enterSurprise?: string;
  envelopeOpen?: string;
  giftOpen?: string;
  lanternLight?: string;
  balloonPop?: string;
  candleBlow?: string;
  starConnect?: string;
  friendFireworks?: string;
  teddyReveal?: string;
  photoMemory?: string;
  finalSurprise?: string;
  keepSmile?: string;
  backgroundMusic?: string;
  bgMusicVolume: number;
  voiceNote?: string;
  voiceNoteLabel?: string;
}

export type StorySectionKey =
  | 'counter'
  | 'message'
  | 'scratchCard'
  | 'capsules'
  | 'voiceNote'
  | 'timeline'
  | 'photos'
  | 'finalSurprise';

export interface SurprisePageToggles {
  welcome: boolean;
  envelope: boolean;
  counter: boolean;
  message: boolean;
  timeline: boolean;
  scratchCard: boolean;
  capsules: boolean;
  voiceNote: boolean;
  photos: boolean;
  finalSurprise: boolean;
}

export interface CustomThemeColors {
  accentHex?: string;
  bgHex?: string;
}

export interface SurpriseConfig {
  recipientRelation: RecipientRelationId;
  pageDesign: PageDesignId;
  pageAnimation?: PageAnimationId;
  occasion: OccasionId;
  revealStyle: RevealStyleId;
  welcomeVisual?: WelcomeVisualId;
  ambientEffect?: AmbientEffectId;
  galleryStyle: GalleryStyleId;
  timerMode?: TimerModeId;
  startDate: string; // YYYY-MM-DD
  startTime: string; // HH:mm (24h, interpreted in Asia/Kolkata IST)
  timezone: string; // 'Asia/Kolkata'
  expiresAt?: string; // YYYY-MM-DDTHH:mm in Asia/Kolkata IST
  maxViews?: number | null;
  welcomeHeading: string;
  welcomeSubtitle: string;
  enterButtonText: string;
  timerHeading: string;
  timerSubtitle: string;
  messageHeading: string;
  specialMessage: string;
  finalButtonText: string;
  finalNote: string;
  theme: ThemeId;
  font: FontId;
  textSize: TextSizeId;
  sounds: SurpriseSounds;
  pages: SurprisePageToggles;
  sectionOrder?: StorySectionKey[];
  milestones: SurpriseMilestone[];
  capsules: SurpriseCapsule[];
  scratchNote: ScratchNoteConfig;
  secretLock: SecretLockConfig;
  customColors?: CustomThemeColors;
}

export interface Surprise {
  id: string;
  slug: string;
  recipientName: string;
  title: string;
  isActive: boolean;
  viewCount?: number;
  config: SurpriseConfig;
  photos: SurprisePhoto[];
  createdAt: string;
  updatedAt: string;
}

export type SurpriseInput = Omit<Surprise, 'id' | 'createdAt' | 'updatedAt' | 'viewCount'>;
