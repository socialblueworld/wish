import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowUpDown,
  Calendar,
  ChevronDown,
  ChevronUp,
  Clock,
  Eye,
  Gift,
  Heart,
  ImagePlus,
  Layers,
  Layout,
  Link2,
  Lock,
  Mail,
  Mic,
  Music,
  Palette,
  Pause,
  Play,
  Plus,
  Power,
  RotateCcw,
  Save,
  SlidersHorizontal,
  Sparkles,
  Square,
  Trash2,
  Type,
  Upload,
  Users,
  Volume2,
} from 'lucide-react';
import { AnimatePresence } from 'motion/react';
import {
  AMBIENT_EFFECTS,
  DEFAULT_DEMO_PHOTOS,
  DEFAULT_SECTION_ORDER,
  DEFAULT_SURPRISE_CONFIG,
  FONTS,
  OCCASION_TEMPLATES,
  PAGE_ANIMATIONS,
  PAGE_DESIGNS,
  RECIPIENT_PRESETS,
  TEXT_SIZES,
  THEMES,
  WELCOME_VISUALS,
  resolvePageAnimation,
  resolveSectionOrder,
  resolveSurfaceTokens,
  resolveThemePalette,
  resolveWelcomeVisual,
} from '../../constants/themes';
import { uploadMediaFile } from '../../services/dataService';
import type {
  AmbientEffectId,
  FontId,
  GalleryStyleId,
  OccasionId,
  PageAnimationId,
  PageDesignId,
  RecipientRelationId,
  RevealStyleId,
  SoundSlot,
  StorySectionKey,
  Surprise,
  SurpriseCapsule,
  SurpriseInput,
  SurpriseMilestone,
  SurprisePageToggles,
  SurprisePhoto,
  TextSizeId,
  ThemeId,
  WelcomeVisualId,
} from '../../types/surprise';
import {
  generateLockSalt,
  hashSecretCode,
  sanitizeMediaUrl,
} from '../../utils/lockCrypto';
import { soundEngine } from '../../utils/soundEngine';
import { formatISTDisplay } from '../../utils/timeCalc';
import { PageTurnTransition } from '../public/PageTurnTransition';

interface SurpriseEditorProps {
  initialSurprise: Surprise | null;
  onSave: (
    input: SurpriseInput,
    existingId?: string,
    options?: { resetViews?: boolean }
  ) => Promise<void>;
  onCancel: () => void;
  onPreview: (draft: Surprise) => void;
}

type EditorTab = 'story' | 'pages' | 'design' | 'photos' | 'sounds';

type SectionCategoryFilter = 'all' | 'notes' | 'interactive' | 'media';

const OPENING_CHAPTER_SPECS: Array<{
  key: 'welcome' | 'envelope';
  stepLabel: string;
  title: string;
  description: string;
  whereLabel: string;
  editTab: EditorTab;
  editTabLabel: string;
}> = [
  {
    key: 'welcome',
    stepLabel: 'Scene 1 · Opening Cover',
    title: 'Welcome Screen (3D Hero Object)',
    description:
      'Very first screen visitors see — 3D Cake, Gift Box, Lantern, Bestie Vinyl, or Crystal Heart with heading & Enter button.',
    whereLabel: 'First screen before Surprise Reveal',
    editTab: 'design',
    editTabLabel: 'Design & Story Tabs',
  },
  {
    key: 'envelope',
    stepLabel: 'Scene 2 · 3D Reveal',
    title: 'Interactive Surprise Reveal',
    description:
      'Interactive 3D Envelope, Gift Box, Sky Lanterns, Birthday Cake Candles, Balloon Pop, or Bhaichara Fist-Bump.',
    whereLabel: 'Plays right after tapping Open Surprise',
    editTab: 'design',
    editTabLabel: 'Design Tab',
  },
];

const STORY_SECTION_SPECS: Record<
  StorySectionKey,
  {
    shortTitle: string;
    title: string;
    description: string;
    sectionGroup: string;
    category: Exclude<SectionCategoryFilter, 'all'>;
    whereLabel: string;
    editTab: EditorTab;
    editTabLabel: string;
  }
> = {
  counter: {
    shortTitle: 'Timer',
    title: 'Elapsed / Countdown Timer',
    description: 'Live Days, Hours, Minutes, and Seconds counter calculated in IST (Count Up or Reverse Birthday).',
    sectionGroup: 'Timer & Notes',
    category: 'notes',
    whereLabel: 'Story Page · Timer Block',
    editTab: 'story',
    editTabLabel: 'Story Tab',
  },
  message: {
    shortTitle: 'Letter',
    title: 'Personal Message Card',
    description: 'Heartfelt personal letter styled automatically to match your chosen Page Design.',
    sectionGroup: 'Timer & Notes',
    category: 'notes',
    whereLabel: 'Story Page · Main Letter Card',
    editTab: 'story',
    editTabLabel: 'Story Tab',
  },
  scratchCard: {
    shortTitle: 'Scratch Note',
    title: 'Scratch-to-Reveal Secret Note',
    description: 'Tactile metallic foil card the recipient scratches away to reveal a hidden message.',
    sectionGroup: 'Interactive Keepsakes',
    category: 'interactive',
    whereLabel: 'Story Page · Foil Scratch Card',
    editTab: 'story',
    editTabLabel: 'Story Tab',
  },
  capsules: {
    shortTitle: 'Open-When',
    title: 'Open-When Keepsakes & Vouchers',
    description: 'Sealed mini-envelopes & treat vouchers the recipient taps to unseal one by one.',
    sectionGroup: 'Interactive Keepsakes',
    category: 'interactive',
    whereLabel: 'Story Page · Sealed Cards Grid',
    editTab: 'story',
    editTabLabel: 'Story Tab',
  },
  voiceNote: {
    shortTitle: 'Voice Note',
    title: 'Voice Note Cassette Player',
    description: 'Animated retro cassette player card (shows whenever you record or upload a voice note).',
    sectionGroup: 'Memories & Audio',
    category: 'media',
    whereLabel: 'Story Page · Cassette Deck',
    editTab: 'sounds',
    editTabLabel: 'Audio Tab',
  },
  timeline: {
    shortTitle: 'Timeline',
    title: 'Story Milestone Timeline',
    description: 'Chapter-by-chapter story timeline highlighting your favorite dates and shared memories.',
    sectionGroup: 'Memories & Audio',
    category: 'media',
    whereLabel: 'Story Page · Milestone Timeline',
    editTab: 'story',
    editTabLabel: 'Story Tab',
  },
  photos: {
    shortTitle: 'Photos',
    title: 'Photo Memories Gallery',
    description: 'Draggable Polaroid Card Stack or widescreen Cinematic Carousel with captions.',
    sectionGroup: 'Memories & Audio',
    category: 'media',
    whereLabel: 'Story Page · Photo Gallery',
    editTab: 'photos',
    editTabLabel: 'Photos Tab',
  },
  finalSurprise: {
    shortTitle: 'Final Note',
    title: 'Final Surprise & Exit Note',
    description: 'Heart confetti finale button, keepsake popup note, and goodbye screen.',
    sectionGroup: 'Ending Finale',
    category: 'notes',
    whereLabel: 'Story Page · Bottom Finale Popup',
    editTab: 'story',
    editTabLabel: 'Story Tab',
  },
};

const SOUND_SLOTS: Array<{ key: SoundSlot; label: string; hint: string }> = [
  { key: 'enterSurprise', label: '1. Enter Surprise Button', hint: 'Played when clicking the welcome button' },
  { key: 'envelopeOpen', label: '2. Envelope / Capsule Unseal', hint: 'Played when tapping wax seals or open-when cards' },
  { key: 'giftOpen', label: '3. Gift Box Unwrapping', hint: 'Played when opening the 3D gift box' },
  { key: 'lanternLight', label: '4. Sky Lantern Wish Light', hint: 'Played when lighting sky lanterns' },
  { key: 'balloonPop', label: '5. Balloon Pop Party', hint: 'Played when tapping celebration balloons' },
  { key: 'candleBlow', label: '6. Birthday Cake Candles', hint: 'Played when blowing out 3D birthday candles' },
  { key: 'starConnect', label: '7. Constellation Star Chime', hint: 'Played when connecting stars in the constellation' },
  { key: 'friendFireworks', label: '8. Friendship Vault Fireworks', hint: 'Played when launching 3D friendship fireworks' },
  { key: 'teddyReveal', label: '9. Keepsake & Scratch Reveal', hint: 'Played when keepsake or scratch note unlocks' },
  { key: 'photoMemory', label: '10. Photo Memory Interaction', hint: 'Played when browsing or zooming photos' },
  { key: 'finalSurprise', label: '11. Final Surprise Button', hint: 'Played when opening the final note' },
  { key: 'keepSmile', label: '12. Keep This Smile Button', hint: 'Played when closing the final note' },
];

export function SurpriseEditor({
  initialSurprise,
  onSave,
  onCancel,
  onPreview,
}: SurpriseEditorProps) {
  const [activeTab, setActiveTab] = useState<EditorTab>('story');
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [uploadingSoundKey, setUploadingSoundKey] = useState<string | null>(null);
  const [photoUrlInput, setPhotoUrlInput] = useState('');
  const [isBgPreviewPlaying, setIsBgPreviewPlaying] = useState(false);
  const [showOccasionPresets, setShowOccasionPresets] = useState(false);
  const [showMobilePreview, setShowMobilePreview] = useState(false);
  const [previewAnimTick, setPreviewAnimTick] = useState(0);
  const [sectionFilter, setSectionFilter] = useState<SectionCategoryFilter>('all');
  const [error, setError] = useState<string | null>(null);

  const [recipientName, setRecipientName] = useState(
    initialSurprise?.recipientName ?? ''
  );
  const [title, setTitle] = useState(initialSurprise?.title ?? '');
  const [slug, setSlug] = useState(initialSurprise?.slug ?? '');
  const [isActive, setIsActive] = useState(initialSurprise?.isActive ?? true);
  const [config, setConfig] = useState(() => ({
    ...DEFAULT_SURPRISE_CONFIG,
    ...(initialSurprise?.config ?? {}),
    sounds: {
      ...DEFAULT_SURPRISE_CONFIG.sounds,
      ...(initialSurprise?.config?.sounds ?? {}),
    },
    pages: {
      ...DEFAULT_SURPRISE_CONFIG.pages,
      ...(initialSurprise?.config?.pages ?? {}),
    },
    sectionOrder: resolveSectionOrder(initialSurprise?.config?.sectionOrder),
    scratchNote: {
      ...DEFAULT_SURPRISE_CONFIG.scratchNote,
      ...(initialSurprise?.config?.scratchNote ?? {}),
    },
    secretLock: {
      ...DEFAULT_SURPRISE_CONFIG.secretLock,
      ...(initialSurprise?.config?.secretLock ?? {}),
    },
    milestones:
      initialSurprise?.config?.milestones && initialSurprise.config.milestones.length > 0
        ? initialSurprise.config.milestones
        : DEFAULT_SURPRISE_CONFIG.milestones,
    capsules:
      initialSurprise?.config?.capsules && initialSurprise.config.capsules.length > 0
        ? initialSurprise.config.capsules
        : DEFAULT_SURPRISE_CONFIG.capsules,
  }));
  const [photos, setPhotos] = useState<SurprisePhoto[]>(
    initialSurprise?.photos ?? []
  );

  const [pendingLockCode, setPendingLockCode] = useState('');
  const [resetViewsOnSave, setResetViewsOnSave] = useState(false);

  const [isRecordingVoice, setIsRecordingVoice] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const unsub = soundEngine.subscribe(() => {
      setIsBgPreviewPlaying(soundEngine.getState().isBgPlaying);
    });
    return () => {
      unsub();
      soundEngine.stopBgMusic();
      soundEngine.stopPreviousSfx();
      if (recordTimerRef.current) window.clearInterval(recordTimerRef.current);
      mediaRecorderRef.current?.stop();
      mediaStreamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const applyRecipientPreset = (relationId: RecipientRelationId) => {
    const preset = RECIPIENT_PRESETS[relationId];
    if (!preset) return;
    setError(null);
    setConfig((prev) => ({
      ...prev,
      recipientRelation: preset.id,
      occasion: preset.occasion,
      pageDesign: preset.pageDesign,
      welcomeVisual: 'auto',
      revealStyle: preset.revealStyle,
      ambientEffect: preset.ambientEffect,
      galleryStyle: preset.galleryStyle,
      theme: preset.theme,
      font: preset.font,
      welcomeHeading: preset.welcomeHeading,
      welcomeSubtitle: preset.welcomeSubtitle,
      enterButtonText: preset.enterButtonText,
      timerHeading: preset.timerHeading,
      timerSubtitle: preset.timerSubtitle,
      messageHeading: preset.messageHeading,
      specialMessage: preset.specialMessage,
      finalButtonText: preset.finalButtonText,
      finalNote: preset.finalNote,
      scratchNote: { ...preset.scratchNote },
      milestones: preset.milestones.map((m) => ({ ...m })),
      capsules: preset.capsules.map((c) => ({ ...c })),
    }));
  };

  const applyOccasionTemplate = (occasionId: OccasionId) => {
    const tpl = OCCASION_TEMPLATES[occasionId];
    if (!tpl) return;
    setError(null);
    setConfig((prev) => ({
      ...prev,
      occasion: tpl.id,
      pageDesign: tpl.pageDesign,
      welcomeVisual: 'auto',
      revealStyle: tpl.revealStyle,
      ambientEffect: tpl.id === 'friendship' ? 'fireworks' : 'auto',
      galleryStyle: tpl.galleryStyle,
      theme: tpl.theme,
      font: tpl.font,
      welcomeHeading: tpl.welcomeHeading,
      welcomeSubtitle: tpl.welcomeSubtitle,
      enterButtonText: tpl.enterButtonText,
      timerHeading: tpl.timerHeading,
      timerSubtitle: tpl.timerSubtitle,
      messageHeading: tpl.messageHeading,
      specialMessage: tpl.specialMessage,
      finalButtonText: tpl.finalButtonText,
      finalNote: tpl.finalNote,
      scratchNote: { ...tpl.scratchNote },
      milestones: tpl.milestones.map((m) => ({ ...m })),
      capsules: tpl.capsules.map((c) => ({ ...c })),
    }));
  };

  const togglePageVisibility = (key: keyof SurprisePageToggles) => {
    const current = config.pages;
    const nextVal = !current[key];
    const enabledCount = Object.values(current).filter(Boolean).length;
    if (!nextVal && enabledCount <= 1) {
      setError('At least one chapter must remain enabled for visitors.');
      return;
    }
    setError(null);
    setConfig((prev) => ({
      ...prev,
      pages: {
        ...prev.pages,
        [key]: nextVal,
      },
    }));
  };

  const moveStorySection = (key: StorySectionKey, dir: -1 | 1) => {
    const current = resolveSectionOrder(config.sectionOrder);
    const idx = current.indexOf(key);
    if (idx === -1) return;
    const target = idx + dir;
    if (target < 0 || target >= current.length) return;
    const next = [...current];
    const [moved] = next.splice(idx, 1);
    next.splice(target, 0, moved);
    setConfig((prev) => ({
      ...prev,
      sectionOrder: next,
    }));
  };

  const sortStorySections = (mode: 'default' | 'memories-first' | 'active-first') => {
    const current = resolveSectionOrder(config.sectionOrder);
    let next: StorySectionKey[];
    if (mode === 'default') {
      next = [...DEFAULT_SECTION_ORDER];
    } else if (mode === 'memories-first') {
      next = [
        'photos',
        'timeline',
        'voiceNote',
        'message',
        'counter',
        'scratchCard',
        'capsules',
        'finalSurprise',
      ];
    } else {
      const activeKeys = current.filter((k) => config.pages[k]);
      const disabledKeys = current.filter((k) => !config.pages[k]);
      next = [...activeKeys, ...disabledKeys];
    }
    setConfig((prev) => ({
      ...prev,
      sectionOrder: next,
    }));
  };

  const handleAddPhotoUrl = () => {
    const safe = sanitizeMediaUrl(photoUrlInput);
    if (!safe) {
      setError('Please enter a valid http:// or https:// image URL.');
      return;
    }
    setError(null);
    setPhotos((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        url: safe,
        caption: '',
        displayOrder: prev.length,
      },
    ]);
    setPhotoUrlInput('');
  };

  const handleToggleBgPreview = () => {
    soundEngine.configureBgMusic(
      config.sounds.backgroundMusic,
      config.sounds.bgMusicVolume ?? 0.35
    );
    soundEngine.setMuted(false);
    soundEngine.toggleBgMusic();
  };

  const handleAddMilestone = () => {
    const nextItem: SurpriseMilestone = {
      id: crypto.randomUUID(),
      dateLabel: 'Special Day',
      title: 'A Favorite Memory',
      note: 'Write a short line about why this moment meant so much.',
    };
    setConfig((prev) => ({
      ...prev,
      milestones: [...prev.milestones, nextItem],
    }));
  };

  const moveMilestone = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= config.milestones.length) return;
    setConfig((prev) => {
      const next = [...prev.milestones];
      const [item] = next.splice(idx, 1);
      next.splice(target, 0, item);
      return { ...prev, milestones: next };
    });
  };

  const handleAddCapsule = () => {
    const nextCap: SurpriseCapsule = {
      id: crypto.randomUUID(),
      badge: 'Open When',
      prompt: 'Open when you need a smile',
      secretNote: 'Write a heartfelt mini-note or gift voucher inside this sealed card.',
    };
    setConfig((prev) => ({
      ...prev,
      capsules: [...prev.capsules, nextCap],
    }));
  };

  const startVoiceRecording = async () => {
    setError(null);
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setError('Microphone recording is not supported in this browser. Please upload an audio file instead.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      const preferredTypes = [
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/mp4',
        'audio/ogg;codecs=opus',
      ];
      const mimeType = preferredTypes.find((t) => MediaRecorder.isTypeSupported(t)) || '';
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);

      recordedChunksRef.current = [];
      recorder.ondataavailable = (evt) => {
        if (evt.data && evt.data.size > 0) {
          recordedChunksRef.current.push(evt.data);
        }
      };

      recorder.onstop = async () => {
        if (recordTimerRef.current) {
          window.clearInterval(recordTimerRef.current);
          recordTimerRef.current = null;
        }
        stream.getTracks().forEach((t) => t.stop());
        mediaStreamRef.current = null;
        setIsRecordingVoice(false);

        const baseMime = (recorder.mimeType || 'audio/webm').split(';')[0].trim().toLowerCase();
        const ext = baseMime.includes('mp4') ? 'm4a' : baseMime.includes('ogg') ? 'ogg' : 'webm';
        const blob = new Blob(recordedChunksRef.current, { type: baseMime });
        if (blob.size < 256) return;

        setUploadingSoundKey('voiceNote');
        try {
          const file = new File([blob], `voice-note-${Date.now()}.${ext}`, { type: baseMime });
          const url = await uploadMediaFile(file, 'audio');
          setConfig((prev) => ({
            ...prev,
            sounds: {
              ...prev.sounds,
              voiceNote: url,
            },
          }));
        } catch (err) {
          setError(err instanceof Error ? err.message : 'Failed to save recorded voice note.');
        } finally {
          setUploadingSoundKey(null);
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start(250);
      setRecordingSeconds(0);
      setIsRecordingVoice(true);
      recordTimerRef.current = window.setInterval(() => {
        setRecordingSeconds((s) => s + 1);
      }, 1000);
    } catch {
      setError('Could not access your microphone. Allow microphone permissions or upload an audio file.');
    }
  };

  const stopVoiceRecording = () => {
    mediaRecorderRef.current?.stop();
  };

  const slugify = (val: string) =>
    val
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '');

  const buildDraftSurprise = (): Surprise => ({
    id: initialSurprise?.id ?? 'preview-draft',
    slug: slugify(slug || recipientName || 'preview'),
    recipientName: recipientName.trim() || 'Someone Special',
    title: title.trim() || 'Keepsake Surprise',
    isActive,
    config,
    photos,
    createdAt: initialSurprise?.createdAt ?? new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });

  const handleSave = async () => {
    setError(null);
    const cleanSlug = slugify(slug);
    if (!recipientName.trim()) {
      setError('Please enter the recipient name or nickname.');
      setActiveTab('story');
      return;
    }
    if (!cleanSlug) {
      setError('Please enter a valid URL slug (letters, numbers, hyphens).');
      setActiveTab('story');
      return;
    }

    let nextSecretLock = { ...config.secretLock };
    if (nextSecretLock.enabled) {
      const trimmedCode = pendingLockCode.trim();
      if (trimmedCode) {
        if (nextSecretLock.mode === 'pin' && !/^\d{4}$/.test(trimmedCode)) {
          setError('Secret PIN must be exactly 4 digits (e.g. 0412).');
          setActiveTab('pages');
          return;
        }
        if (nextSecretLock.mode === 'date' && !trimmedCode) {
          setError('Please choose a valid secret date.');
          setActiveTab('pages');
          return;
        }
        const salt = generateLockSalt();
        const hash = await hashSecretCode(trimmedCode, salt);
        nextSecretLock = {
          ...nextSecretLock,
          salt,
          hash,
        };
      } else if (!nextSecretLock.hash || !nextSecretLock.salt) {
        setError(
          nextSecretLock.mode === 'pin'
            ? 'Please enter a 4-digit secret PIN or disable the secret lock.'
            : 'Please select a special date or disable the secret lock.'
        );
        setActiveTab('pages');
        return;
      }
    }

    const finalConfig = {
      ...config,
      secretLock: nextSecretLock,
    };

    setSaving(true);
    try {
      await onSave(
        {
          slug: cleanSlug,
          recipientName: recipientName.trim(),
          title: title.trim() || `Surprise for ${recipientName.trim()}`,
          isActive,
          config: finalConfig,
          photos: photos.map((p, idx) => ({ ...p, displayOrder: idx })),
        },
        initialSurprise?.id,
        initialSurprise?.id ? { resetViews: resetViewsOnSave } : undefined
      );
      setPendingLockCode('');
      setResetViewsOnSave(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save surprise.');
    } finally {
      setSaving(false);
    }
  };

  const handlePhotoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setError(null);
    setUploadingPhoto(true);
    try {
      const uploaded: SurprisePhoto[] = [];
      for (let i = 0; i < files.length; i++) {
        const url = await uploadMediaFile(files[i], 'photos');
        uploaded.push({
          id: crypto.randomUUID(),
          url,
          caption: '',
          displayOrder: photos.length + i,
        });
      }
      setPhotos((prev) => [...prev, ...uploaded]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Photo upload failed.');
    } finally {
      setUploadingPhoto(false);
      e.target.value = '';
    }
  };

  const movePhoto = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= photos.length) return;
    setPhotos((prev) => {
      const next = [...prev];
      const [item] = next.splice(idx, 1);
      next.splice(target, 0, item);
      return next.map((p, i) => ({ ...p, displayOrder: i }));
    });
  };

  const handleSoundUpload = async (
    slot: SoundSlot | 'backgroundMusic' | 'voiceNote',
    e: ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setUploadingSoundKey(slot);
    try {
      const url = await uploadMediaFile(file, 'audio');
      setConfig((prev) => ({
        ...prev,
        sounds: {
          ...prev.sounds,
          [slot]: url,
        },
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Audio upload failed.');
    } finally {
      setUploadingSoundKey(null);
      e.target.value = '';
    }
  };

  const previewTheme = resolveThemePalette(config);
  const previewSurface = resolveSurfaceTokens(config, previewTheme);
  const previewFont = FONTS[config.font];
  const previewTextSize = TEXT_SIZES[config.textSize];
  const totalPages = Object.keys(DEFAULT_SURPRISE_CONFIG.pages).length;
  const enabledPagesCount = Object.values(config.pages).filter(Boolean).length;

  const revealLabelMap: Record<RevealStyleId, string> = {
    envelope: '3D Love Envelope & Teddy',
    'gift-box': '3D Gift Box Unwrap',
    'sky-lanterns': '3D Sky Lanterns',
    'balloon-pop': 'Balloon Pop Party',
    'cake-candles': '3D Birthday Cake & Candles',
    'star-constellation': 'Starlight Constellation',
    'friendship-vault': '3D Bhaichara Fist-Bump, Crown & Fireworks',
  };

  const resolvedWelcomeVisual = resolveWelcomeVisual(config);
  const resolvedWelcomeLabel = WELCOME_VISUALS[resolvedWelcomeVisual]?.name || '3D Welcome Hero';
  const resolvedPageAnimation = resolvePageAnimation(config);
  const resolvedPageAnimLabel = PAGE_ANIMATIONS[resolvedPageAnimation]?.name || 'Book Page Flip';

  const startingSceneLabel = config.pages.welcome
    ? `Welcome Screen (${resolvedWelcomeLabel})`
    : config.pages.envelope
      ? revealLabelMap[config.revealStyle || 'envelope']
      : 'Story Chapters';

  const orderedStoryKeys = resolveSectionOrder(config.sectionOrder);
  const enabledStoryOrderKeys = orderedStoryKeys.filter((k) => config.pages[k]);
  const storyPositionMap = enabledStoryOrderKeys.reduce(
    (acc, key, idx) => {
      acc[key] = idx + 1;
      return acc;
    },
    {} as Partial<Record<StorySectionKey, number>>
  );

  const getSectionWhereText = (key: StorySectionKey) => {
    const pos = storyPositionMap[key];
    return pos
      ? `Wishing Page · Story Section #${pos} (Active)`
      : 'Wishing Page · Hidden (Enable in Chapters)';
  };

  const filteredStoryKeys =
    sectionFilter === 'all'
      ? orderedStoryKeys
      : orderedStoryKeys.filter((k) => STORY_SECTION_SPECS[k].category === sectionFilter);

  const safeVoiceUrl = sanitizeMediaUrl(config.sounds.voiceNote);
  const recMin = String(Math.floor(recordingSeconds / 60)).padStart(2, '0');
  const recSec = String(recordingSeconds % 60).padStart(2, '0');

  return (
    <div className="space-y-5 sm:space-y-6 pb-24 sm:pb-6">
      {/* Editor Header Bar */}
      <div className="flex items-center justify-between gap-3 pb-3.5 sm:pb-4 border-b border-slate-800">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[42px] min-w-[42px] p-2 rounded-xl border border-slate-800 bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white flex items-center justify-center shrink-0 transition-colors cursor-pointer"
            aria-label="Back to surprises list"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <h2 className="text-base sm:text-xl font-semibold text-white truncate">
              {initialSurprise ? `Edit: ${initialSurprise.recipientName}` : 'New Surprise'}
            </h2>
            <p className="text-xs text-slate-400 truncate">
              {slug ? `/?s=${slugify(slug)}` : 'Choose recipient, design & story'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onPreview(buildDraftSurprise())}
          className="sm:hidden min-h-[40px] px-3 py-2 rounded-xl border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-200 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Eye className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Preview</span>
        </button>

        <div className="hidden sm:flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onPreview(buildDraftSurprise())}
            className="px-4 py-2 rounded-xl border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-200 text-sm font-medium inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Eye className="w-4 h-4" aria-hidden="true" />
            <span>Preview</span>
          </button>

          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white text-sm font-medium inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Save className="w-4 h-4" aria-hidden="true" />
            <span>{saving ? 'Saving...' : initialSurprise ? 'Save Changes' : 'Create Surprise'}</span>
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/30 text-sm text-red-200"
        >
          {error}
        </div>
      )}

      {/* Segmented Studio Navigation: single-row horizontal scroll on mobile */}
      <div className="flex sm:inline-flex items-center gap-1 p-1 rounded-xl bg-slate-900 border border-slate-800 overflow-x-auto no-scrollbar w-full sm:w-auto">
        {(
          [
            { id: 'story', shortLabel: 'Story', label: 'Who & Story', icon: Heart },
            { id: 'design', shortLabel: 'Design', label: 'Page Design & Surprise', icon: Layout },
            {
              id: 'pages',
              shortLabel: `Chapters (${enabledPagesCount})`,
              label: `Chapters & Lock (${enabledPagesCount}/${totalPages})`,
              icon: SlidersHorizontal,
            },
            {
              id: 'photos',
              shortLabel: `Photos (${photos.length})`,
              label: `Photos (${photos.length})`,
              icon: ImagePlus,
            },
            { id: 'sounds', shortLabel: 'Audio', label: 'Voice & Music', icon: Volume2 },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-[40px] px-3 sm:px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 sm:gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-slate-800 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="sm:hidden">{tab.shortLabel}</span>
              <span className="hidden sm:inline">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: RECIPIENT CATEGORY, OCCASION PRESETS, STORY & CAPSULES */}
      {activeTab === 'story' && (
        <div className="space-y-5 sm:space-y-6">
          {/* Recipient Presets: compact 2-col grid on mobile */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 sm:p-6 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-rose-300" aria-hidden="true" />
                <h3 className="text-sm font-semibold text-white">
                  Who is this surprise for?
                </h3>
              </div>
              <span className="hidden sm:inline text-xs text-slate-400">
                Auto-loads matching page design, reveal animation & personal copy
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 sm:gap-3">
              {(Object.keys(RECIPIENT_PRESETS) as RecipientRelationId[]).map((rid) => {
                const preset = RECIPIENT_PRESETS[rid];
                const selected = config.recipientRelation === rid;
                return (
                  <button
                    key={rid}
                    type="button"
                    onClick={() => applyRecipientPreset(rid)}
                    className={`text-left p-3 sm:p-3.5 rounded-xl border transition-all cursor-pointer ${
                      selected
                        ? 'border-rose-400 bg-slate-800/90 shadow-md'
                        : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5 mb-0.5 sm:mb-1">
                      <span className="text-xs sm:text-sm font-semibold text-white truncate">
                        {preset.label}
                      </span>
                      {selected && (
                        <span className="w-2 h-2 rounded-full bg-rose-400 shrink-0 sm:hidden" />
                      )}
                    </div>
                    <p className="text-[11px] font-medium text-slate-300 line-clamp-1 sm:mb-1">
                      {preset.shortTag}
                    </p>
                    <p className="hidden sm:block text-xs text-slate-400 leading-relaxed line-clamp-2">
                      {preset.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Occasion Templates: collapsible for faster mobile editing */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 sm:p-6 space-y-3">
            <button
              type="button"
              onClick={() => setShowOccasionPresets((v) => !v)}
              aria-expanded={showOccasionPresets}
              className="w-full min-h-[40px] flex items-center justify-between gap-3 text-left cursor-pointer"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-rose-300 shrink-0" aria-hidden="true" />
                  <h3 className="text-sm font-semibold text-white">Occasion Templates</h3>
                </div>
                <p className="text-xs text-slate-400 mt-0.5 truncate">
                  Active: {OCCASION_TEMPLATES[config.occasion]?.name || 'Custom'} · Tap to switch preset
                </p>
              </div>
              <span className="px-2.5 py-1.5 rounded-lg border border-slate-700 bg-slate-950/70 text-xs text-slate-300 inline-flex items-center gap-1 shrink-0">
                <span>{showOccasionPresets ? 'Hide' : 'Choose'}</span>
                {showOccasionPresets ? (
                  <ChevronUp className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </span>
            </button>

            {showOccasionPresets && (
              <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-3 pt-2 border-t border-slate-800/80">
                {(Object.keys(OCCASION_TEMPLATES) as OccasionId[]).map((oid) => {
                  const tpl = OCCASION_TEMPLATES[oid];
                  const selected = config.occasion === oid;
                  return (
                    <button
                      key={oid}
                      type="button"
                      onClick={() => {
                        applyOccasionTemplate(oid);
                        setShowOccasionPresets(false);
                      }}
                      className={`text-left p-3 sm:p-3.5 rounded-xl border transition-all cursor-pointer ${
                        selected
                          ? 'border-rose-400 bg-slate-800/80'
                          : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-0.5">
                        <span className="text-xs sm:text-sm font-medium text-white truncate">
                          {tpl.name}
                        </span>
                        {selected && (
                          <span className="text-[11px] font-medium text-rose-300 shrink-0">
                            Active
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] sm:text-xs text-slate-400 leading-relaxed line-clamp-2">
                        {tpl.tagline}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 sm:gap-6">
            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 sm:p-6 space-y-4">
              <div>
                <h3 className="text-sm font-semibold text-white">Identity & Link</h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Page Setup · Sets public link (/?s=...) and recipient title across all scenes
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Recipient Name / Nickname
                  </label>
                  <input
                    type="text"
                    value={recipientName}
                    onChange={(e) => {
                      setRecipientName(e.target.value);
                      if (!initialSurprise && !slug) {
                        setSlug(slugify(e.target.value));
                      }
                    }}
                    placeholder="e.g. Aarav / Mom & Dad / Ananya"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-rose-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Unique URL Slug
                  </label>
                  <input
                    type="text"
                    value={slug}
                    onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'))}
                    placeholder="e.g. bestie-birthday-2026"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm font-mono text-white focus:outline-none focus:border-rose-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Surprise Title
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Best Friend Birthday Keepsake"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-rose-400"
                  />
                </div>

                <div className="flex items-end pb-1">
                  <label className="flex items-center gap-2.5 text-sm text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isActive}
                      onChange={(e) => setIsActive(e.target.checked)}
                      className="w-4 h-4 accent-rose-500 rounded"
                    />
                    <span>Active (public link enabled)</span>
                  </label>
                </div>
              </div>

              {/* Auto-Expiry Date & Max Open Limit Controls */}
              <div className="pt-3 border-t border-slate-800 space-y-3">
                <div className="flex items-start gap-2">
                  <Clock className="w-4 h-4 text-rose-300 mt-0.5 shrink-0" aria-hidden="true" />
                  <div>
                    <h4 className="text-xs font-semibold text-slate-200">
                      Auto-Deactivate & Open Limit
                    </h4>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Automatically deactivate this link after a specific date/time (IST) or after a chosen number of opens (e.g. 2 or 3 times).
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <label className="block text-xs text-slate-300">
                        Active Until (Auto-Expire IST)
                      </label>
                      {config.expiresAt && (
                        <button
                          type="button"
                          onClick={() => setConfig({ ...config, expiresAt: '' })}
                          className="text-[11px] text-rose-300 hover:text-rose-200 cursor-pointer"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                    <input
                      type="datetime-local"
                      value={config.expiresAt || ''}
                      onChange={(e) => setConfig({ ...config, expiresAt: e.target.value })}
                      className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs sm:text-sm text-white tabular-nums focus:outline-none focus:border-rose-400"
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-slate-300 mb-1.5">
                      Max Opens Allowed
                    </label>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {[
                        { label: 'Unlimited', val: null },
                        { label: '1x', val: 1 },
                        { label: '2x', val: 2 },
                        { label: '3x', val: 3 },
                        { label: '5x', val: 5 },
                      ].map((opt) => {
                        const currentMax =
                          typeof config.maxViews === 'number' && config.maxViews > 0
                            ? config.maxViews
                            : null;
                        const active = currentMax === opt.val;
                        return (
                          <button
                            key={opt.label}
                            type="button"
                            onClick={() => setConfig({ ...config, maxViews: opt.val })}
                            className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium tabular-nums transition-colors cursor-pointer ${
                              active
                                ? 'border-rose-400 bg-slate-800 text-white'
                                : 'border-slate-800 bg-slate-950/70 text-slate-300 hover:border-slate-700'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                      <input
                        type="number"
                        min={1}
                        max={9999}
                        value={
                          typeof config.maxViews === 'number' && config.maxViews > 0
                            ? config.maxViews
                            : ''
                        }
                        onChange={(e) => {
                          const raw = parseInt(e.target.value, 10);
                          setConfig({
                            ...config,
                            maxViews: !Number.isNaN(raw) && raw > 0 ? raw : null,
                          });
                        }}
                        placeholder="Custom"
                        aria-label="Custom max opens"
                        className="w-20 px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white tabular-nums focus:outline-none focus:border-rose-400"
                      />
                    </div>
                  </div>
                </div>

                {initialSurprise && (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-950/60 border border-slate-800/90 px-3.5 py-2.5 text-xs">
                    <span className="text-slate-300 tabular-nums">
                      Opened so far:{' '}
                      <strong className="text-white">
                        {initialSurprise.viewCount ?? 0}
                        {typeof config.maxViews === 'number' && config.maxViews > 0
                          ? ` / ${config.maxViews}`
                          : ''}
                      </strong>{' '}
                      {(initialSurprise.viewCount ?? 0) === 1 ? 'time' : 'times'}
                    </span>
                    <label className="inline-flex items-center gap-2 text-rose-200 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={resetViewsOnSave}
                        onChange={(e) => setResetViewsOnSave(e.target.checked)}
                        className="w-3.5 h-3.5 accent-rose-500 rounded"
                      />
                      <span>Reset open count to 0 on save</span>
                    </label>
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-slate-800 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <div>
                    <h4 className="text-xs font-semibold text-slate-200">
                      Live Countdown / Elapsed Timer (Asia/Kolkata IST)
                    </h4>
                    <p className="text-[11px] text-rose-300/90 mt-0.5">
                      {getSectionWhereText('counter')}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      {!config.pages.counter
                        ? 'Deactivated — timer and date are hidden for visitors.'
                        : config.timerMode === 'countdown'
                          ? 'Reverse mode — counting down to the upcoming Birthday / target time.'
                          : 'Forward mode — counting elapsed time since the start date.'}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => togglePageVisibility('counter')}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      config.pages.counter
                        ? 'border-amber-500/40 bg-amber-500/10 text-amber-200 hover:bg-amber-500/20'
                        : 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25'
                    }`}
                  >
                    <Power className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{config.pages.counter ? 'Deactivate Timer' : 'Activate Timer'}</span>
                  </button>
                </div>

                {/* Timer Direction Selector: Count Up vs Reverse Birthday Countdown */}
                <div
                  className={`grid grid-cols-1 sm:grid-cols-2 gap-2.5 transition-opacity ${
                    config.pages.counter ? '' : 'opacity-45 pointer-events-none'
                  }`}
                >
                  <button
                    type="button"
                    disabled={!config.pages.counter}
                    onClick={() => setConfig({ ...config, timerMode: 'elapsed' })}
                    className={`text-left px-3 py-2.5 rounded-xl border text-xs transition-all cursor-pointer ${
                      (config.timerMode || 'elapsed') === 'elapsed'
                        ? 'border-rose-400 bg-slate-800 text-white'
                        : 'border-slate-800 bg-slate-950/70 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    <span className="block font-medium">Count Up (Time Since)</span>
                    <span className="block text-[11px] opacity-80 mt-0.5">
                      Memories / days passed since a date
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={!config.pages.counter}
                    onClick={() => setConfig({ ...config, timerMode: 'countdown' })}
                    className={`text-left px-3 py-2.5 rounded-xl border text-xs transition-all cursor-pointer ${
                      config.timerMode === 'countdown'
                        ? 'border-rose-400 bg-slate-800 text-white'
                        : 'border-slate-800 bg-slate-950/70 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    <span className="block font-medium">Reverse Countdown (Birthday)</span>
                    <span className="block text-[11px] opacity-80 mt-0.5">
                      Time remaining until Birthday / event
                    </span>
                  </button>
                </div>

                <div
                  className={`grid grid-cols-1 sm:grid-cols-2 gap-4 transition-opacity ${
                    config.pages.counter ? '' : 'opacity-45 pointer-events-none'
                  }`}
                >
                  <div>
                    <label className="block text-xs text-slate-400 mb-1.5">
                      {config.timerMode === 'countdown' ? 'Birthday / Target Date' : 'Start Date'}
                    </label>
                    <input
                      type="date"
                      disabled={!config.pages.counter}
                      value={config.startDate}
                      onChange={(e) => setConfig({ ...config, startDate: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white tabular-nums focus:outline-none focus:border-rose-400"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1.5">
                      {config.timerMode === 'countdown'
                        ? 'Target Time (IST · e.g. 00:00)'
                        : 'Start Time (IST)'}
                    </label>
                    <input
                      type="time"
                      disabled={!config.pages.counter}
                      value={config.startTime}
                      onChange={(e) => setConfig({ ...config, startTime: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white tabular-nums focus:outline-none focus:border-rose-400"
                    />
                  </div>
                </div>
                {config.pages.counter && (
                  <p className="text-xs text-slate-400">
                    {config.timerMode === 'countdown' ? 'Counting down to: ' : 'Computed anchor: '}
                    {formatISTDisplay(config.startDate, config.startTime)}
                  </p>
                )}
              </div>

              <div className="pt-3 border-t border-slate-800 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-xs font-semibold text-slate-200">
                    Scratch-to-Reveal Hidden Note
                  </h4>
                  <span className="text-[11px] text-rose-300/90">
                    {getSectionWhereText('scratchCard')}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Card Heading</label>
                    <input
                      type="text"
                      value={config.scratchNote.heading}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          scratchNote: { ...config.scratchNote, heading: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-rose-400"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Foil Prompt Text</label>
                    <input
                      type="text"
                      value={config.scratchNote.coverLabel}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          scratchNote: { ...config.scratchNote, coverLabel: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-rose-400"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">
                    Hidden Secret Note (revealed after scratching)
                  </label>
                  <textarea
                    rows={2}
                    value={config.scratchNote.secretText}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        scratchNote: { ...config.scratchNote, secretText: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-rose-400"
                  />
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 sm:p-6 space-y-4">
              <div>
                <h3 className="text-sm font-semibold text-white">Welcome & Personal Notes</h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Scene 1 (Welcome Cover) · {getSectionWhereText('message')} · Finale Popup
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Welcome Heading
                  </label>
                  <input
                    type="text"
                    value={config.welcomeHeading}
                    onChange={(e) => setConfig({ ...config, welcomeHeading: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-rose-400"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Enter Button Label
                  </label>
                  <input
                    type="text"
                    value={config.enterButtonText}
                    onChange={(e) => setConfig({ ...config, enterButtonText: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-rose-400"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Welcome Subtitle
                </label>
                <input
                  type="text"
                  value={config.welcomeSubtitle}
                  onChange={(e) => setConfig({ ...config, welcomeSubtitle: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-rose-400"
                />
              </div>

              <div
                className={`grid grid-cols-1 sm:grid-cols-2 gap-4 transition-opacity ${
                  config.pages.counter ? '' : 'opacity-50'
                }`}
              >
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Counter Heading {!config.pages.counter && '(Timer Deactivated)'}
                  </label>
                  <input
                    type="text"
                    disabled={!config.pages.counter}
                    value={config.timerHeading}
                    onChange={(e) => setConfig({ ...config, timerHeading: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-rose-400"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Counter Supporting Text
                  </label>
                  <input
                    type="text"
                    disabled={!config.pages.counter}
                    value={config.timerSubtitle}
                    onChange={(e) => setConfig({ ...config, timerSubtitle: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-rose-400"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Personal Message Heading
                </label>
                <input
                  type="text"
                  value={config.messageHeading}
                  onChange={(e) => setConfig({ ...config, messageHeading: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-rose-400"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Special Message
                </label>
                <textarea
                  rows={4}
                  value={config.specialMessage}
                  onChange={(e) => setConfig({ ...config, specialMessage: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-rose-400"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Final Button Text
                  </label>
                  <input
                    type="text"
                    value={config.finalButtonText}
                    onChange={(e) => setConfig({ ...config, finalButtonText: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-rose-400"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Final Popup Note
                  </label>
                  <textarea
                    rows={2}
                    value={config.finalNote}
                    onChange={(e) => setConfig({ ...config, finalNote: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-rose-400"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Open-When Keepsakes & Vouchers Editor */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-rose-300" aria-hidden="true" />
                <div>
                  <h3 className="text-sm font-semibold text-white">Open-When Keepsakes & Vouchers</h3>
                  <p className="text-[11px] text-rose-300/90 mt-0.5">
                    {getSectionWhereText('capsules')}
                  </p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Interactive sealed cards visitors tap to unseal (great for dates, friend treats, or appreciation notes).
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleAddCapsule}
                className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-medium text-white inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Voucher Card</span>
              </button>
            </div>

            {config.capsules.length === 0 ? (
              <p className="text-xs text-slate-400 py-4 text-center border border-dashed border-slate-800 rounded-xl">
                No voucher cards yet. Click “Add Voucher Card” above.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {config.capsules.map((cap, idx) => (
                  <div
                    key={cap.id}
                    className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-rose-300 tabular-nums">
                        Card {idx + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setConfig((prev) => ({
                            ...prev,
                            capsules: prev.capsules.filter((item) => item.id !== cap.id),
                          }))
                        }
                        className="p-1 rounded hover:bg-red-500/20 text-slate-400 hover:text-red-300 cursor-pointer"
                        aria-label="Delete keepsake card"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <input
                      type="text"
                      value={cap.badge}
                      onChange={(e) => {
                        const val = e.target.value;
                        setConfig((prev) => ({
                          ...prev,
                          capsules: prev.capsules.map((item) =>
                            item.id === cap.id ? { ...item, badge: val } : item
                          ),
                        }));
                      }}
                      placeholder="Badge (e.g. Date Voucher)"
                      className="w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs text-rose-200 focus:outline-none focus:border-rose-400"
                    />
                    <input
                      type="text"
                      value={cap.prompt}
                      onChange={(e) => {
                        const val = e.target.value;
                        setConfig((prev) => ({
                          ...prev,
                          capsules: prev.capsules.map((item) =>
                            item.id === cap.id ? { ...item, prompt: val } : item
                          ),
                        }));
                      }}
                      placeholder="Front prompt"
                      className="w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs font-medium text-white focus:outline-none focus:border-rose-400"
                    />
                    <textarea
                      rows={2}
                      value={cap.secretNote}
                      onChange={(e) => {
                        const val = e.target.value;
                        setConfig((prev) => ({
                          ...prev,
                          capsules: prev.capsules.map((item) =>
                            item.id === cap.id ? { ...item, secretNote: val } : item
                          ),
                        }));
                      }}
                      placeholder="Hidden note inside"
                      className="w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-300 focus:outline-none focus:border-rose-400"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Story Milestones Editor */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-white">Story Timeline Milestones</h3>
                <p className="text-[11px] text-rose-300/90 mt-0.5">
                  {getSectionWhereText('timeline')}
                </p>
                <p className="text-xs text-slate-400 mt-0.5">
                  Chapters shown on the vertical story timeline. Reorder, edit, or add as many as you like.
                </p>
              </div>
              <button
                type="button"
                onClick={handleAddMilestone}
                className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-medium text-white inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Milestone</span>
              </button>
            </div>

            {config.milestones.length === 0 ? (
              <p className="text-xs text-slate-400 py-4 text-center border border-dashed border-slate-800 rounded-xl">
                No milestones yet. Click “Add Milestone” to create your first chapter.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {config.milestones.map((m, idx) => (
                  <div
                    key={m.id}
                    className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-rose-300 tabular-nums">
                        Chapter {idx + 1}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => moveMilestone(idx, -1)}
                          disabled={idx === 0}
                          className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white disabled:opacity-30 cursor-pointer"
                          aria-label="Move milestone earlier"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveMilestone(idx, 1)}
                          disabled={idx === config.milestones.length - 1}
                          className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white disabled:opacity-30 cursor-pointer"
                          aria-label="Move milestone later"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setConfig((prev) => ({
                              ...prev,
                              milestones: prev.milestones.filter((item) => item.id !== m.id),
                            }))
                          }
                          className="p-1 rounded hover:bg-red-500/20 text-slate-400 hover:text-red-300 cursor-pointer"
                          aria-label="Delete milestone"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <input
                      type="text"
                      value={m.dateLabel}
                      onChange={(e) => {
                        const val = e.target.value;
                        setConfig((prev) => ({
                          ...prev,
                          milestones: prev.milestones.map((item) =>
                            item.id === m.id ? { ...item, dateLabel: val } : item
                          ),
                        }));
                      }}
                      placeholder="Date / Chapter label"
                      className="w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs text-rose-200 focus:outline-none focus:border-rose-400"
                    />
                    <input
                      type="text"
                      value={m.title}
                      onChange={(e) => {
                        const val = e.target.value;
                        setConfig((prev) => ({
                          ...prev,
                          milestones: prev.milestones.map((item) =>
                            item.id === m.id ? { ...item, title: val } : item
                          ),
                        }));
                      }}
                      placeholder="Milestone title"
                      className="w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs font-medium text-white focus:outline-none focus:border-rose-400"
                    />
                    <textarea
                      rows={2}
                      value={m.note}
                      onChange={(e) => {
                        const val = e.target.value;
                        setConfig((prev) => ({
                          ...prev,
                          milestones: prev.milestones.map((item) =>
                            item.id === m.id ? { ...item, note: val } : item
                          ),
                        }));
                      }}
                      placeholder="Short memory description"
                      className="w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-300 focus:outline-none focus:border-rose-400"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: PAGE DESIGN, REVEAL TYPES & COLOR THEMES */}
      {activeTab === 'design' && (
        <div className="space-y-4 lg:space-y-0 lg:grid lg:grid-cols-12 lg:gap-6 lg:items-start">
          {/* Mobile Inline Preview Toggle */}
          <div className="lg:hidden">
            <button
              type="button"
              onClick={() => setShowMobilePreview((v) => !v)}
              aria-expanded={showMobilePreview}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-800 bg-slate-900/80 hover:bg-slate-900 text-xs font-medium text-slate-200 flex items-center justify-between gap-2 cursor-pointer"
            >
              <span className="inline-flex items-center gap-2 truncate">
                <Eye className="w-4 h-4 text-rose-300 shrink-0" />
                <span className="truncate">
                  {PAGE_DESIGNS[config.pageDesign]?.name} · {previewTheme.name}
                </span>
              </span>
              <span className="inline-flex items-center gap-1 text-rose-300 shrink-0">
                <span>{showMobilePreview ? 'Hide Preview' : 'Show Preview'}</span>
                {showMobilePreview ? (
                  <ChevronUp className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </span>
            </button>
          </div>

          <div className="lg:col-span-7 space-y-5 sm:space-y-6 order-2 lg:order-1">
            {/* Page Design Layouts */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 sm:p-6 space-y-3.5 sm:space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Layout className="w-4 h-4 text-rose-300" />
                  <h3 className="text-sm font-semibold text-white">
                    Page Design Style (Distinct Page Layouts)
                  </h3>
                </div>
                <span className="text-[11px] text-slate-400">
                  Each style changes layout, navigation & structure
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-3.5">
                {(Object.keys(PAGE_DESIGNS) as PageDesignId[]).map((pid) => {
                  const spec = PAGE_DESIGNS[pid];
                  const selected = config.pageDesign === pid;
                  const modeBadge =
                    pid === 'editorial-magazine'
                      ? 'Flip-Book Pages'
                      : pid === 'minimal-bento'
                        ? 'Clickable Bento Grid'
                        : pid === 'retro-mixtape'
                          ? 'Playable Track Deck'
                          : pid === 'scrapbook-polaroid'
                            ? 'Taped Collage Desk'
                            : 'Floating 3D Scroll';
                  return (
                    <button
                      key={pid}
                      type="button"
                      onClick={() => {
                        setConfig({ ...config, pageDesign: pid });
                        setPreviewAnimTick((t) => t + 1);
                      }}
                      className={`text-left p-4 rounded-xl border transition-all cursor-pointer ${
                        selected
                          ? 'border-rose-400 bg-slate-800/80 shadow-md'
                          : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="text-sm font-semibold text-white">{spec.name}</span>
                        <span className="text-[11px] text-slate-400">
                          {modeBadge} · {spec.isLightPaper ? 'Light' : 'Dark'}
                        </span>
                      </div>
                      <p className="text-xs text-rose-200/90 mb-1">{spec.subtitle}</p>
                      <p className="text-xs text-slate-400 leading-relaxed">{spec.description}</p>
                    </button>
                  );
                })}
              </div>

              {/* Page Transition & Chapter Animation Selector */}
              <div className="pt-4 border-t border-slate-800 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-rose-300" />
                    <h4 className="text-sm font-semibold text-white">
                      Page Transition & Chapter Animation
                    </h4>
                  </div>
                  <span className="text-[11px] text-rose-300/90">
                    Active: {resolvedPageAnimLabel}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {(Object.keys(PAGE_ANIMATIONS) as PageAnimationId[]).map((aid) => {
                    const anim = PAGE_ANIMATIONS[aid];
                    const selected = (config.pageAnimation || 'auto') === aid;
                    return (
                      <button
                        key={aid}
                        type="button"
                        onClick={() => {
                          setConfig({ ...config, pageAnimation: aid });
                          setPreviewAnimTick((t) => t + 1);
                        }}
                        className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
                          selected
                            ? 'border-rose-400 bg-slate-800/80'
                            : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-0.5">
                          <span className="text-xs sm:text-sm font-medium text-white">
                            {anim.name}
                          </span>
                          <span className="text-[11px] text-rose-300/90">
                            {aid === 'auto'
                              ? `→ ${PAGE_ANIMATIONS[resolvePageAnimation({ pageAnimation: 'auto', pageDesign: config.pageDesign })].badge}`
                              : anim.badge}
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 leading-relaxed">
                          {anim.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Starting Screen 3D Hero Objects + Surprise Reveal + Atmosphere + Gallery Mode */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 sm:p-6 space-y-5">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-rose-300" />
                    <h3 className="text-sm font-semibold text-white">
                      Starting Screen Object (Welcome Hero — Dil / Cake / Gift / Lantern)
                    </h3>
                  </div>
                  <span className="text-[11px] text-rose-300/90">
                    {config.pages.welcome ? 'Scene 1 · Opening Cover (Active)' : 'Scene 1 · Hidden in Chapters'}
                  </span>
                </div>
                <p className="text-xs text-slate-400 mb-3">
                  Choose what appears on the very first welcome screen instead of a fixed 3D Heart. Smart Match auto-adapts to Brother, Sister, Birthday, Anniversary, Love Letter, and Parents.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {(Object.keys(WELCOME_VISUALS) as WelcomeVisualId[]).map((vid) => {
                    const spec = WELCOME_VISUALS[vid];
                    const selected = (config.welcomeVisual || 'auto') === vid;
                    return (
                      <button
                        key={vid}
                        type="button"
                        onClick={() => setConfig({ ...config, welcomeVisual: vid })}
                        className={`text-left p-4 rounded-xl border transition-all cursor-pointer ${
                          selected
                            ? 'border-rose-400 bg-slate-800/80'
                            : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-medium text-white">{spec.name}</p>
                          {vid === 'auto' && (
                            <span className="text-[11px] font-medium text-rose-300">
                              → {WELCOME_VISUALS[resolvedWelcomeVisual].name.replace('3D ', '')}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-400 mt-1 leading-relaxed">{spec.description}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-4 border-t border-slate-800">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2">
                    <Gift className="w-4 h-4 text-rose-300" />
                    <h3 className="text-sm font-semibold text-white">Surprise Type & Interactive Reveal</h3>
                  </div>
                  <span className="text-[11px] text-rose-300/90">
                    {config.pages.envelope ? 'Scene 2 · After Welcome Screen (Active)' : 'Scene 2 · Skipped in Chapters'}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {(
                    [
                      {
                        id: 'envelope',
                        title: '3D Love Envelope & Teddy',
                        desc: 'Wax seal breaks open in 3D as a teddy bear & rising keepsake emerge.',
                      },
                      {
                        id: 'gift-box',
                        title: '3D Gift Box Unwrap',
                        desc: 'Satin gift box with gold ribbon and bow pops open with rising sparkles.',
                      },
                      {
                        id: 'sky-lanterns',
                        title: '3D Sky Lanterns Wish',
                        desc: 'Tap glowing lanterns to ignite warm flames and float wishes into the starry sky.',
                      },
                      {
                        id: 'balloon-pop',
                        title: 'Balloon Pop Celebration',
                        desc: 'Tap floating celebration balloons to pop wishes & confetti before the story.',
                      },
                      {
                        id: 'cake-candles',
                        title: '3D Birthday Cake & Candles',
                        desc: 'Interactive 3D frosted cake with flickering candles that blow out with a wish.',
                      },
                      {
                        id: 'star-constellation',
                        title: 'Starlight Constellation',
                        desc: 'Connect glowing stars in the night sky to trace a luminous constellation.',
                      },
                      {
                        id: 'friendship-vault',
                        title: '3D Bhaichara Fist-Bump & Fireworks',
                        desc: 'Twin 3D golden fists bump with a shockwave as a Royal Crown rises on top with fireworks.',
                      },
                    ] as Array<{ id: RevealStyleId; title: string; desc: string }>
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setConfig({ ...config, revealStyle: opt.id })}
                      className={`text-left p-4 rounded-xl border transition-all cursor-pointer ${
                        config.revealStyle === opt.id
                          ? 'border-rose-400 bg-slate-800/80'
                          : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                      }`}
                    >
                      <p className="text-sm font-medium text-white">{opt.title}</p>
                      <p className="text-xs text-slate-400 mt-1 leading-relaxed">{opt.desc}</p>
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-slate-800">
                <div className="flex items-center gap-2 mb-3">
                  <Sparkles className="w-4 h-4 text-rose-300" />
                  <h3 className="text-sm font-semibold text-white">Animated Atmosphere & Particles</h3>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {(Object.keys(AMBIENT_EFFECTS) as AmbientEffectId[]).map((eid) => {
                    const effect = AMBIENT_EFFECTS[eid];
                    const selected = (config.ambientEffect || 'auto') === eid;
                    return (
                      <button
                        key={eid}
                        type="button"
                        onClick={() => setConfig({ ...config, ambientEffect: eid })}
                        className={`text-left p-4 rounded-xl border transition-all cursor-pointer ${
                          selected
                            ? 'border-rose-400 bg-slate-800/80'
                            : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                        }`}
                      >
                        <p className="text-sm font-medium text-white">{effect.name}</p>
                        <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                          {effect.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-4 border-t border-slate-800">
                <div className="flex items-center gap-2 mb-3">
                  <Layers className="w-4 h-4 text-rose-300" />
                  <h3 className="text-sm font-semibold text-white">Photo Gallery Mode</h3>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {(
                    [
                      {
                        id: 'polaroid-stack',
                        title: 'Polaroid Card Stack',
                        desc: 'Flick, drag, or tap layered keepsake polaroids off the deck.',
                      },
                      {
                        id: 'carousel',
                        title: 'Cinematic Carousel',
                        desc: 'Widescreen framed gallery with gentle slides and captions.',
                      },
                    ] as Array<{ id: GalleryStyleId; title: string; desc: string }>
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setConfig({ ...config, galleryStyle: opt.id })}
                      className={`text-left p-4 rounded-xl border transition-all cursor-pointer ${
                        config.galleryStyle === opt.id
                          ? 'border-rose-400 bg-slate-800/80'
                          : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                      }`}
                    >
                      <p className="text-sm font-medium text-white">{opt.title}</p>
                      <p className="text-xs text-slate-400 mt-1 leading-relaxed">{opt.desc}</p>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* 6 Colour Themes */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 sm:p-6">
              <div className="flex items-center gap-2 mb-4">
                <Palette className="w-4 h-4 text-rose-300" />
                <h3 className="text-sm font-semibold text-white">Colour Theme</h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {(Object.keys(THEMES) as ThemeId[]).map((tid) => {
                  const t = THEMES[tid];
                  const selected = config.theme === tid;
                  return (
                    <button
                      key={tid}
                      type="button"
                      onClick={() => setConfig({ ...config, theme: tid })}
                      className={`text-left p-4 rounded-xl border transition-all cursor-pointer ${
                        selected
                          ? 'border-rose-400 bg-slate-800/80'
                          : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-medium text-white">{t.name}</span>
                        <div className="flex items-center gap-1">
                          {t.swatches.map((hex) => (
                            <span
                              key={hex}
                              className="w-3.5 h-3.5 rounded-full border border-white/20"
                              style={{ backgroundColor: hex }}
                            />
                          ))}
                        </div>
                      </div>
                      <p className="text-xs text-slate-400">{t.description}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Typography */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 sm:p-6">
              <div className="flex items-center gap-2 mb-4">
                <Type className="w-4 h-4 text-slate-400" />
                <h3 className="text-sm font-semibold text-white">Typography Pairing</h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {(Object.keys(FONTS) as FontId[]).map((fid) => {
                  const f = FONTS[fid];
                  const selected = config.font === fid;
                  return (
                    <button
                      key={fid}
                      type="button"
                      onClick={() => setConfig({ ...config, font: fid })}
                      className={`text-left p-4 rounded-xl border transition-all cursor-pointer ${
                        selected
                          ? 'border-rose-400 bg-slate-800/80'
                          : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                      }`}
                    >
                      <p
                        className="text-lg font-semibold text-white mb-1"
                        style={{ fontFamily: f.displayFont }}
                      >
                        {f.name}
                      </p>
                      <p className="text-xs text-slate-400">{f.subtitle}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Custom Color Fine-Tuning */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <div>
                  <h3 className="text-sm font-semibold text-white">Custom Color Override</h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Fine-tune the heart, button glow, and background colors beyond the preset themes.
                  </p>
                </div>
                {(config.customColors?.accentHex || config.customColors?.bgHex) && (
                  <button
                    type="button"
                    onClick={() => setConfig({ ...config, customColors: undefined })}
                    className="px-3 py-1.5 rounded-lg border border-slate-700 hover:bg-slate-800 text-xs text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset Colors</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 cursor-pointer">
                  <div>
                    <span className="block text-xs font-medium text-white">
                      Accent & Button Color
                    </span>
                    <span className="block text-xs font-mono text-slate-400 mt-0.5">
                      {previewTheme.heartHex}
                    </span>
                  </div>
                  <input
                    type="color"
                    value={config.customColors?.accentHex || THEMES[config.theme].heartHex}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        customColors: {
                          ...config.customColors,
                          accentHex: e.target.value,
                        },
                      })
                    }
                    className="w-10 h-10 rounded-lg border border-slate-700 bg-transparent cursor-pointer"
                  />
                </label>

                <label className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 cursor-pointer">
                  <div>
                    <span className="block text-xs font-medium text-white">
                      Background Mood Color
                    </span>
                    <span className="block text-xs font-mono text-slate-400 mt-0.5">
                      {previewTheme.bgHex}
                    </span>
                  </div>
                  <input
                    type="color"
                    value={config.customColors?.bgHex || THEMES[config.theme].bgHex}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        customColors: {
                          ...config.customColors,
                          bgHex: e.target.value,
                        },
                      })
                    }
                    className="w-10 h-10 rounded-lg border border-slate-700 bg-transparent cursor-pointer"
                  />
                </label>
              </div>
            </div>

            {/* Text Size */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 sm:p-6">
              <h3 className="text-sm font-semibold text-white mb-4">Text Size</h3>
              <div className="grid grid-cols-3 gap-3">
                {(Object.keys(TEXT_SIZES) as TextSizeId[]).map((sid) => {
                  const s = TEXT_SIZES[sid];
                  const selected = config.textSize === sid;
                  return (
                    <button
                      key={sid}
                      type="button"
                      onClick={() => setConfig({ ...config, textSize: sid })}
                      className={`py-2.5 px-4 rounded-xl border text-sm font-medium transition-all cursor-pointer ${
                        selected
                          ? 'border-rose-400 bg-slate-800/80 text-white'
                          : 'border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      {s.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Live Design & Animation Studio Preview */}
          <div
            className={`${
              showMobilePreview ? 'block' : 'hidden lg:block'
            } lg:col-span-5 rounded-2xl border border-slate-800 overflow-hidden shadow-xl lg:sticky lg:top-20 order-1 lg:order-2`}
          >
            <div className="px-4 py-2.5 bg-slate-900 border-b border-slate-800 flex items-center justify-between gap-2 text-xs text-slate-400">
              <div className="min-w-0 truncate">
                <span className="text-slate-200 font-medium">
                  {PAGE_DESIGNS[config.pageDesign]?.name}
                </span>
                <span className="mx-1.5" aria-hidden="true">·</span>
                <span className="text-rose-300">{resolvedPageAnimLabel}</span>
              </div>
              <button
                type="button"
                onClick={() => setPreviewAnimTick((t) => t + 1)}
                className="px-2.5 py-1 rounded-lg border border-slate-700 bg-slate-950 hover:bg-slate-800 text-[11px] font-medium text-slate-200 inline-flex items-center gap-1 shrink-0 cursor-pointer"
                title="Replay transition animation"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Replay Anim</span>
              </button>
            </div>
            <div
              className="p-5 sm:p-6 transition-all duration-300 overflow-hidden"
              style={{
                background:
                  previewSurface.designId === 'minimal-bento'
                    ? `linear-gradient(to right, rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.035) 1px, transparent 1px), ${previewSurface.pageBg}`
                    : previewSurface.pageBg,
                backgroundSize:
                  previewSurface.designId === 'scrapbook-polaroid'
                    ? '18px 18px, auto'
                    : previewSurface.designId === 'minimal-bento'
                      ? '28px 28px, 28px 28px, auto'
                      : undefined,
                color: previewSurface.textPrimary,
                fontFamily: previewFont.bodyFont,
              }}
            >
              <AnimatePresence mode="wait">
                <PageTurnTransition
                  key={`studio-preview-${config.pageDesign}-${resolvedPageAnimation}-${previewAnimTick}`}
                  animation={resolvedPageAnimation}
                >
                  <div className="space-y-3.5">
                    <div
                      className={
                        previewSurface.designId === 'editorial-magazine'
                          ? 'border p-4 text-center space-y-2'
                          : previewSurface.designId === 'scrapbook-polaroid'
                            ? 'border border-dashed p-4 text-center space-y-2 -rotate-1 relative'
                            : previewSurface.designId === 'minimal-bento'
                              ? 'text-left space-y-1.5'
                              : 'text-center space-y-2'
                      }
                      style={{
                        backgroundColor:
                          previewSurface.designId === 'editorial-magazine' ||
                          previewSurface.designId === 'scrapbook-polaroid'
                            ? previewSurface.cardBg
                            : undefined,
                        borderColor: previewSurface.cardBorder,
                        borderRadius:
                          previewSurface.designId === 'scrapbook-polaroid' ? '12px' : undefined,
                      }}
                    >
                      <p
                        className="text-[10px] tracking-widest uppercase"
                        style={{ color: previewSurface.textAccent }}
                      >
                        {RECIPIENT_PRESETS[config.recipientRelation]?.label} · For{' '}
                        {recipientName || 'Someone Special'}
                      </p>
                      <h4
                        className="font-semibold text-balance leading-tight"
                        style={{
                          fontFamily: previewFont.displayFont,
                          fontSize: `calc(${previewTextSize.heroHeading} * 0.54)`,
                          color: previewSurface.textPrimary,
                        }}
                      >
                        {config.welcomeHeading}
                      </h4>
                      <p
                        className="opacity-90 text-xs"
                        style={{
                          color: previewSurface.textSecondary,
                        }}
                      >
                        {config.welcomeSubtitle}
                      </p>
                    </div>

                    {previewSurface.designId === 'minimal-bento' ? (
                      <div className="grid grid-cols-12 gap-2.5 text-left">
                        <div
                          className="col-span-7 rounded-xl p-3 border space-y-1.5"
                          style={{
                            backgroundColor: previewSurface.cardBg,
                            borderColor: previewSurface.cardBorder,
                          }}
                        >
                          <div className="flex items-center justify-between text-[10px] font-mono" style={{ color: previewSurface.textAccent }}>
                            <span>01 // LETTER</span>
                            <span>[Open]</span>
                          </div>
                          <p
                            className="font-semibold text-xs truncate"
                            style={{ fontFamily: previewFont.displayFont }}
                          >
                            {config.messageHeading}
                          </p>
                          <p
                            className="text-[11px] line-clamp-2"
                            style={{ color: previewSurface.textSecondary }}
                          >
                            {config.specialMessage}
                          </p>
                        </div>
                        <div
                          className="col-span-5 rounded-xl p-3 border flex flex-col justify-between"
                          style={{
                            backgroundColor: previewSurface.cardBg,
                            borderColor: previewSurface.cardBorder,
                          }}
                        >
                          <div className="flex items-center justify-between text-[10px] font-mono" style={{ color: previewSurface.textAccent }}>
                            <span>02 // CLOCK</span>
                            <span>[Open]</span>
                          </div>
                          <p className="text-sm font-semibold tabular-nums">
                            {!config.pages.counter
                              ? 'Timer Off'
                              : config.timerMode === 'countdown'
                                ? '05d : 11h Left'
                                : '24d : 06h'}
                          </p>
                        </div>
                        <div
                          className="col-span-12 rounded-xl px-3 py-2 border flex items-center justify-between text-[10px] font-mono"
                          style={{
                            backgroundColor: previewSurface.cardBg,
                            borderColor: previewSurface.cardBorder,
                            color: previewSurface.textSecondary,
                          }}
                        >
                          <span>Tap any tile on live page to open spotlight view</span>
                          <span style={{ color: previewSurface.textAccent }}>Bento Grid</span>
                        </div>
                      </div>
                    ) : previewSurface.designId === 'editorial-magazine' ? (
                      <div
                        className="rounded-xl p-3.5 border text-left space-y-2.5"
                        style={{
                          backgroundColor: previewSurface.cardBg,
                          borderColor: previewSurface.cardBorder,
                        }}
                      >
                        <div
                          className="flex items-center justify-between pb-2 border-b text-[10px] uppercase tracking-widest"
                          style={{ borderColor: previewSurface.dividerColor, color: previewSurface.textAccent }}
                        >
                          <span>Chapter 01 · Flip-Book Spread</span>
                          <span>Page 1 / {enabledStoryOrderKeys.length || 1}</span>
                        </div>
                        <p className="font-semibold text-xs" style={{ fontFamily: previewFont.displayFont }}>
                          {config.messageHeading}
                        </p>
                        <p className="text-[11px] line-clamp-2" style={{ color: previewSurface.textSecondary }}>
                          {config.specialMessage}
                        </p>
                        <div
                          className="flex items-center justify-between pt-2 border-t text-[10px] font-medium"
                          style={{ borderColor: previewSurface.dividerColor }}
                        >
                          <span style={{ color: previewSurface.textSecondary }}>← Prev Page</span>
                          <span
                            className="px-2 py-0.5 rounded"
                            style={{ backgroundColor: previewSurface.textPrimary, color: '#FAF6F0' }}
                          >
                            Next Page →
                          </span>
                        </div>
                      </div>
                    ) : previewSurface.designId === 'retro-mixtape' ? (
                      <div className="grid grid-cols-12 gap-2.5 text-left">
                        <div
                          className="col-span-5 rounded-xl p-2.5 border space-y-1.5"
                          style={{
                            backgroundColor: previewSurface.cardBg,
                            borderColor: previewSurface.cardBorder,
                          }}
                        >
                          <p className="text-[9px] font-mono uppercase" style={{ color: previewSurface.textAccent }}>
                            Side A Tracklist
                          </p>
                          <p className="text-[10px] font-medium truncate" style={{ color: previewSurface.textPrimary }}>
                            ▶ 01. Story Clock
                          </p>
                          <p className="text-[10px] truncate" style={{ color: previewSurface.textSecondary }}>
                            02. Liner Notes
                          </p>
                          <p className="text-[10px] truncate" style={{ color: previewSurface.textSecondary }}>
                            03. Photos
                          </p>
                        </div>
                        <div
                          className="col-span-7 rounded-xl p-3 border space-y-1.5"
                          style={{
                            backgroundColor: previewSurface.cardBg,
                            borderColor: previewSurface.cardBorder,
                          }}
                        >
                          <span
                            className="text-[9px] uppercase tracking-widest font-medium block"
                            style={{ color: previewSurface.textAccent }}
                          >
                            Now Playing · Deck
                          </span>
                          <p className="text-xs font-semibold truncate" style={{ fontFamily: previewFont.displayFont }}>
                            {config.messageHeading}
                          </p>
                          <p className="text-[10px] line-clamp-2" style={{ color: previewSurface.textSecondary }}>
                            {config.specialMessage}
                          </p>
                        </div>
                      </div>
                    ) : previewSurface.designId === 'scrapbook-polaroid' ? (
                      <div className="grid grid-cols-12 gap-2.5 text-left">
                        <div
                          className="col-span-7 rounded-xl p-3 border border-dashed rotate-[0.8deg]"
                          style={{
                            backgroundColor: previewSurface.cardBg,
                            borderColor: previewSurface.cardBorder,
                            backgroundImage:
                              'repeating-linear-gradient(transparent, transparent 17px, rgba(139, 108, 86, 0.14) 18px)',
                          }}
                        >
                          <p className="font-semibold text-xs mb-1" style={{ fontFamily: previewFont.displayFont }}>
                            {config.messageHeading}
                          </p>
                          <p className="text-[11px] line-clamp-2" style={{ color: previewSurface.textSecondary }}>
                            {config.specialMessage}
                          </p>
                        </div>
                        <div
                          className="col-span-5 rounded-xl p-3 border border-dashed -rotate-[1.2deg] flex flex-col justify-between"
                          style={{
                            backgroundColor: previewSurface.cardBg,
                            borderColor: previewSurface.cardBorder,
                          }}
                        >
                          <span className="text-[10px] uppercase tracking-wide" style={{ color: previewSurface.textAccent }}>
                            Pinned Desk
                          </span>
                          <span className="text-[11px] font-semibold">Collage Spread</span>
                        </div>
                      </div>
                    ) : (
                      <div
                        className={`${previewSurface.radiusClass} p-4 border text-center`}
                        style={{
                          backgroundColor: previewSurface.cardBg,
                          borderColor: previewSurface.cardBorder,
                          boxShadow: previewSurface.cardShadow,
                        }}
                      >
                        <p
                          className="font-semibold text-sm mb-1"
                          style={{
                            fontFamily: previewFont.displayFont,
                            color: previewSurface.textPrimary,
                          }}
                        >
                          {config.messageHeading}
                        </p>
                        <p
                          className="text-xs leading-relaxed line-clamp-3"
                          style={{ color: previewSurface.textSecondary }}
                        >
                          {config.specialMessage}
                        </p>
                      </div>
                    )}

                    <div className="text-center pt-1 space-y-1">
                      <span
                        className="inline-block px-5 py-2 rounded-xl text-xs font-medium"
                        style={
                          previewSurface.isLightPaper
                            ? {
                                background: previewSurface.textPrimary,
                                color: '#FAF6F0',
                                boxShadow: previewSurface.cardShadow,
                              }
                            : {
                                background: previewTheme.buttonBg,
                                color: previewTheme.buttonText,
                                boxShadow: previewTheme.buttonGlow,
                              }
                        }
                      >
                        {revealLabelMap[config.revealStyle || 'envelope']}
                      </span>
                      <p
                        className="text-[11px] opacity-80"
                        style={{ color: previewSurface.textAccent }}
                      >
                        Hero: {resolvedWelcomeLabel} · Anim: {resolvedPageAnimLabel}
                      </p>
                    </div>
                  </div>
                </PageTurnTransition>
              </AnimatePresence>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: CHAPTERS VISIBILITY & SECRET LOCK */}
      {activeTab === 'pages' && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Power
                  className={`w-4 h-4 ${isActive ? 'text-emerald-400' : 'text-amber-400'}`}
                  aria-hidden="true"
                />
                <h3 className="text-sm font-semibold text-white">
                  Master Surprise Link ({isActive ? 'Enabled' : 'Disabled'})
                </h3>
              </div>
              <p className="text-xs text-slate-400">
                {isActive
                  ? 'Visitors opening this link can view all enabled chapters below.'
                  : 'This entire surprise link is turned off. Visitors will see an Unavailable notice.'}
              </p>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={isActive}
              onClick={() => setIsActive(!isActive)}
              className={`px-4 py-2 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                isActive
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/25'
                  : 'bg-amber-500/15 border-amber-500/40 text-amber-300 hover:bg-amber-500/25'
              }`}
            >
              {isActive ? 'Link Active — Click to Disable' : 'Link Disabled — Click to Enable'}
            </button>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Lock
                    className={`w-4 h-4 ${
                      config.secretLock.enabled ? 'text-rose-300' : 'text-slate-400'
                    }`}
                    aria-hidden="true"
                  />
                  <h3 className="text-sm font-semibold text-white">
                    Secret Unlock Screen ({config.secretLock.enabled ? 'Locked' : 'Open'})
                  </h3>
                </div>
                <p className="text-xs text-slate-400">
                  Require a 4-digit PIN or special date before the surprise opens (stored safely as a salted SHA-256 hash).
                </p>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={config.secretLock.enabled}
                onClick={() =>
                  setConfig((prev) => ({
                    ...prev,
                    secretLock: {
                      ...prev.secretLock,
                      enabled: !prev.secretLock.enabled,
                    },
                  }))
                }
                className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors cursor-pointer ${
                  config.secretLock.enabled
                    ? 'bg-rose-600 border-rose-400'
                    : 'bg-slate-800 border-slate-700'
                }`}
                aria-label="Toggle secret unlock screen"
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform ${
                    config.secretLock.enabled ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            {config.secretLock.enabled && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-3 border-t border-slate-800">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Lock Method
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setPendingLockCode('');
                        setConfig((prev) => ({
                          ...prev,
                          secretLock: { ...prev.secretLock, mode: 'pin' },
                        }));
                      }}
                      className={`py-2 px-3 rounded-xl border text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                        config.secretLock.mode === 'pin'
                          ? 'border-rose-400 bg-slate-800 text-white'
                          : 'border-slate-800 bg-slate-950 text-slate-400'
                      }`}
                    >
                      <Lock className="w-3.5 h-3.5" />
                      <span>4-Digit PIN</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPendingLockCode('');
                        setConfig((prev) => ({
                          ...prev,
                          secretLock: { ...prev.secretLock, mode: 'date' },
                        }));
                      }}
                      className={`py-2 px-3 rounded-xl border text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                        config.secretLock.mode === 'date'
                          ? 'border-rose-400 bg-slate-800 text-white'
                          : 'border-slate-800 bg-slate-950 text-slate-400'
                      }`}
                    >
                      <Calendar className="w-3.5 h-3.5" />
                      <span>Special Date</span>
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    {config.secretLock.mode === 'pin' ? '4-Digit Secret PIN' : 'Special Date Code'}
                  </label>
                  {config.secretLock.mode === 'pin' ? (
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={4}
                      value={pendingLockCode}
                      onChange={(e) =>
                        setPendingLockCode(e.target.value.replace(/\D/g, '').slice(0, 4))
                      }
                      placeholder={config.secretLock.hash ? '•••• (leave blank to keep current)' : 'e.g. 1402'}
                      className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm font-mono tracking-widest text-white focus:outline-none focus:border-rose-400"
                    />
                  ) : (
                    <input
                      type="date"
                      value={pendingLockCode}
                      onChange={(e) => setPendingLockCode(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm tabular-nums text-white focus:outline-none focus:border-rose-400"
                    />
                  )}
                  {config.secretLock.hash && !pendingLockCode && (
                    <p className="text-[11px] text-emerald-400 mt-1">
                      Lock code saved — enter a new value only if you want to change it.
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Optional Hint for Visitor
                  </label>
                  <input
                    type="text"
                    value={config.secretLock.hint ?? ''}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        secretLock: { ...prev.secretLock, hint: e.target.value },
                      }))
                    }
                    placeholder="e.g. The day we first met (DDMM)"
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-rose-400"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
              <div>
                <h3 className="text-sm font-semibold text-white">
                  Wishing Page Structure, Location & Section Order
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Starts at: <span className="text-rose-300 font-medium">{startingSceneLabel}</span> · Every card shows where it renders & which tab edits it.
                </p>
              </div>

              {enabledPagesCount < totalPages && (
                <button
                  type="button"
                  onClick={() =>
                    setConfig((prev) => ({
                      ...prev,
                      pages: { ...DEFAULT_SURPRISE_CONFIG.pages },
                    }))
                  }
                  className="min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-700 hover:bg-slate-800 text-xs text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Enable All Chapters</span>
                </button>
              )}
            </div>

            {/* Live Wishing Page Flow Strip */}
            <div className="rounded-xl border border-slate-800/90 bg-slate-950/70 px-3.5 py-2.5 text-xs text-slate-300 leading-relaxed">
              <span className="text-slate-400 font-medium mr-1.5">Live Visitor Path:</span>
              {config.secretLock.enabled && (
                <>
                  <span className="text-rose-300 font-medium">PIN Lock</span>
                  <span className="mx-1.5 text-slate-500" aria-hidden="true">→</span>
                </>
              )}
              {config.pages.welcome && (
                <>
                  <span className="text-white font-medium">Welcome Cover</span>
                  <span className="mx-1.5 text-slate-500" aria-hidden="true">→</span>
                </>
              )}
              {config.pages.envelope && (
                <>
                  <span className="text-white font-medium">3D Reveal</span>
                  <span className="mx-1.5 text-slate-500" aria-hidden="true">→</span>
                </>
              )}
              <span className="text-slate-200">
                {enabledStoryOrderKeys.length > 0
                  ? enabledStoryOrderKeys
                      .map((k, idx) => `${idx + 1}. ${STORY_SECTION_SPECS[k].shortTitle}`)
                      .join(' · ')
                  : 'Cover Only'}
              </span>
            </div>

            {/* Group 1: Fixed Opening Screens */}
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                  1. Opening Screens (Shown Before Story Page)
                </h4>
                <span className="text-[11px] text-slate-400">Fixed intro sequence</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {OPENING_CHAPTER_SPECS.map((item) => {
                  const enabled = config.pages[item.key];
                  return (
                    <div
                      key={item.key}
                      className={`rounded-xl border p-4 flex flex-col justify-between gap-3 transition-colors ${
                        enabled
                          ? 'border-slate-700/90 bg-slate-950/60'
                          : 'border-slate-800/70 bg-slate-950/30 opacity-75'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-rose-300/90 font-medium">
                            <span>{item.stepLabel}</span>
                            <span aria-hidden="true">·</span>
                            <span className="text-slate-400 font-normal">{item.whereLabel}</span>
                          </div>
                          <p className="text-sm font-medium text-white">{item.title}</p>
                          <p className="text-xs text-slate-400 leading-relaxed">
                            {item.description}
                          </p>
                        </div>

                        <button
                          type="button"
                          role="switch"
                          aria-checked={enabled}
                          aria-label={`Toggle ${item.title}`}
                          onClick={() => togglePageVisibility(item.key)}
                          className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors cursor-pointer ${
                            enabled
                              ? 'bg-rose-600 border-rose-400'
                              : 'bg-slate-800 border-slate-700'
                          }`}
                        >
                          <span
                            className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform ${
                              enabled ? 'translate-x-6' : 'translate-x-1'
                            }`}
                          />
                        </button>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-slate-800/80 text-[11px]">
                        <span className="text-slate-400">
                          Edited in: <span className="text-slate-200">{item.editTabLabel}</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => setActiveTab(item.editTab)}
                          className="text-rose-300 hover:text-rose-200 font-medium inline-flex items-center gap-1 cursor-pointer"
                        >
                          <span>Edit Content</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Group 2: Sortable Story Page Sections */}
            <div className="pt-4 border-t border-slate-800 space-y-3.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                    2. Story Page Feature Sections (Sort & Reorder)
                  </h4>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Use ↑ / ↓ arrows or quick sort to change the section order on your live wishing page.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] text-slate-400 inline-flex items-center gap-1 mr-1">
                    <ArrowUpDown className="w-3 h-3" />
                    <span>Quick Sort:</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => sortStorySections('default')}
                    className="min-h-[34px] px-2.5 py-1 rounded-lg border border-slate-700 bg-slate-950/70 hover:bg-slate-800 text-xs text-slate-200 cursor-pointer"
                  >
                    Default
                  </button>
                  <button
                    type="button"
                    onClick={() => sortStorySections('memories-first')}
                    className="min-h-[34px] px-2.5 py-1 rounded-lg border border-slate-700 bg-slate-950/70 hover:bg-slate-800 text-xs text-slate-200 cursor-pointer"
                  >
                    Photos First
                  </button>
                  <button
                    type="button"
                    onClick={() => sortStorySections('active-first')}
                    className="min-h-[34px] px-2.5 py-1 rounded-lg border border-slate-700 bg-slate-950/70 hover:bg-slate-800 text-xs text-slate-200 cursor-pointer"
                  >
                    Active Top
                  </button>
                </div>
              </div>

              {/* Section Category Filter */}
              <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-950 border border-slate-800 overflow-x-auto no-scrollbar">
                {(
                  [
                    { id: 'all', label: 'All Sections (8)' },
                    { id: 'notes', label: 'Timer, Notes & Finale' },
                    { id: 'interactive', label: 'Interactive Keepsakes' },
                    { id: 'media', label: 'Photos, Voice & Timeline' },
                  ] as const
                ).map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSectionFilter(cat.id)}
                    className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      sectionFilter === cat.id
                        ? 'bg-slate-800 text-white'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {filteredStoryKeys.map((key) => {
                  const meta = STORY_SECTION_SPECS[key];
                  const enabled = config.pages[key];
                  const orderIdx = orderedStoryKeys.indexOf(key);
                  const livePos = storyPositionMap[key];

                  return (
                    <div
                      key={key}
                      className={`rounded-xl border p-4 flex flex-col justify-between gap-3 transition-colors ${
                        enabled
                          ? 'border-slate-700/90 bg-slate-950/60'
                          : 'border-slate-800/70 bg-slate-950/30 opacity-75'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-medium">
                            <span className={enabled ? 'text-rose-300 tabular-nums' : 'text-slate-400'}>
                              {livePos ? `Story #${livePos}` : 'Hidden'}
                            </span>
                            <span className="text-slate-500" aria-hidden="true">·</span>
                            <span className="text-slate-300">{meta.sectionGroup}</span>
                            <span className="text-slate-500" aria-hidden="true">·</span>
                            <span className="text-slate-400 font-normal">{meta.whereLabel}</span>
                          </div>
                          <p className="text-sm font-medium text-white">{meta.title}</p>
                          <p className="text-xs text-slate-400 leading-relaxed">
                            {meta.description}
                          </p>
                        </div>

                        <button
                          type="button"
                          role="switch"
                          aria-checked={enabled}
                          aria-label={`Toggle ${meta.title}`}
                          onClick={() => togglePageVisibility(key)}
                          className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors cursor-pointer ${
                            enabled
                              ? 'bg-rose-600 border-rose-400'
                              : 'bg-slate-800 border-slate-700'
                          }`}
                        >
                          <span
                            className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform ${
                              enabled ? 'translate-x-6' : 'translate-x-1'
                            }`}
                          />
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-slate-800/80 text-[11px]">
                        <div className="flex items-center gap-2">
                          <span className="text-slate-400">
                            Edited in: <span className="text-slate-200">{meta.editTabLabel}</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => setActiveTab(meta.editTab)}
                            className="text-rose-300 hover:text-rose-200 font-medium inline-flex items-center gap-1 cursor-pointer"
                          >
                            <span>Edit</span>
                            <ArrowRight className="w-3 h-3" />
                          </button>
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => moveStorySection(key, -1)}
                            disabled={orderIdx <= 0}
                            className="min-h-[34px] min-w-[34px] px-2 rounded-lg border border-slate-800 bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white disabled:opacity-30 inline-flex items-center justify-center gap-1 cursor-pointer"
                            aria-label={`Move ${meta.title} earlier`}
                            title="Move section earlier"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveStorySection(key, 1)}
                            disabled={orderIdx === orderedStoryKeys.length - 1}
                            className="min-h-[34px] min-w-[34px] px-2 rounded-lg border border-slate-800 bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white disabled:opacity-30 inline-flex items-center justify-center gap-1 cursor-pointer"
                            aria-label={`Move ${meta.title} later`}
                            title="Move section later"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: PHOTO MEMORIES */}
      {activeTab === 'photos' && (
        <div className="space-y-5">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3.5 sm:gap-4">
              <div>
                <h3 className="text-sm font-semibold text-white">Photo Memories Gallery</h3>
                <p className="text-[11px] text-rose-300/90 mt-0.5">
                  {getSectionWhereText('photos')}
                </p>
                <p className="text-xs text-slate-400 mt-0.5">
                  Upload photos, paste an image URL, customize captions, and pick stack vs carousel mode.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
                <div className="grid grid-cols-2 sm:flex items-center gap-1 p-1 rounded-xl bg-slate-950 border border-slate-800 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={() => setConfig({ ...config, galleryStyle: 'polaroid-stack' })}
                    className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                      config.galleryStyle === 'polaroid-stack'
                        ? 'bg-slate-800 text-white'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Polaroid Stack
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfig({ ...config, galleryStyle: 'carousel' })}
                    className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                      config.galleryStyle === 'carousel'
                        ? 'bg-slate-800 text-white'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Carousel
                  </button>
                </div>

                {photos.length === 0 && (
                  <button
                    type="button"
                    onClick={() => setPhotos(DEFAULT_DEMO_PHOTOS)}
                    className="flex-1 sm:flex-initial min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-700 bg-slate-900 hover:bg-slate-800 text-xs font-medium text-slate-200 cursor-pointer"
                  >
                    Load Starter Photos
                  </button>
                )}
                <label className="flex-1 sm:flex-initial min-h-[42px] px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-sm font-medium inline-flex items-center justify-center gap-2 cursor-pointer">
                  <Upload className="w-4 h-4" aria-hidden="true" />
                  <span>{uploadingPhoto ? 'Uploading...' : 'Upload Photos'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    disabled={uploadingPhoto}
                    onChange={handlePhotoUpload}
                    className="sr-only"
                  />
                </label>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-2 pt-3 border-t border-slate-800/80">
              <div className="relative flex-1">
                <Link2 className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                <input
                  type="url"
                  value={photoUrlInput}
                  onChange={(e) => setPhotoUrlInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddPhotoUrl();
                    }
                  }}
                  placeholder="Or paste direct image URL (https://...)"
                  className="w-full min-h-[42px] pl-9 pr-3.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-rose-400"
                />
              </div>
              <button
                type="button"
                onClick={handleAddPhotoUrl}
                className="w-full sm:w-auto min-h-[42px] px-4 py-2 rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-700 text-xs sm:text-sm font-medium text-white shrink-0 cursor-pointer"
              >
                Add Image URL
              </button>
            </div>
          </div>

          {photos.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-800 p-10 sm:p-12 text-center text-slate-400 text-sm">
              No photos added yet. Upload photos above or load starter photos to preview the gallery.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4">
              {photos.map((photo, idx) => (
                <div
                  key={photo.id}
                  className="rounded-2xl border border-slate-800 bg-slate-900/60 p-3.5 sm:p-4 flex gap-3.5 sm:gap-4 items-start"
                >
                  <img
                    src={photo.url}
                    alt={photo.caption || `Memory ${idx + 1}`}
                    className="w-20 h-20 sm:w-24 sm:h-20 rounded-xl object-cover shrink-0 border border-slate-800"
                  />
                  <div className="flex-1 min-w-0 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-slate-400 tabular-nums">
                        Photo {idx + 1}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => movePhoto(idx, -1)}
                          disabled={idx === 0}
                          className="min-h-[36px] min-w-[36px] p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white disabled:opacity-30 flex items-center justify-center cursor-pointer"
                          aria-label="Move photo up"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => movePhoto(idx, 1)}
                          disabled={idx === photos.length - 1}
                          className="min-h-[36px] min-w-[36px] p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white disabled:opacity-30 flex items-center justify-center cursor-pointer"
                          aria-label="Move photo down"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setPhotos((prev) =>
                              prev
                                .filter((p) => p.id !== photo.id)
                                .map((p, i) => ({ ...p, displayOrder: i }))
                            )
                          }
                          className="min-h-[36px] min-w-[36px] p-1.5 rounded-lg hover:bg-red-500/20 text-slate-400 hover:text-red-300 flex items-center justify-center cursor-pointer"
                          aria-label="Remove photo"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <input
                      type="text"
                      value={photo.caption}
                      onChange={(e) => {
                        const val = e.target.value;
                        setPhotos((prev) =>
                          prev.map((p) => (p.id === photo.id ? { ...p, caption: val } : p))
                        );
                      }}
                      placeholder="Optional caption for this memory..."
                      className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-rose-400"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 5: VOICE NOTE CASSETTE & SOUND SYSTEM */}
      {activeTab === 'sounds' && (
        <div className="space-y-5">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center shrink-0">
                  <Mic className="w-5 h-5 text-rose-300" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-white">
                    Voice Note (Cassette Player Card)
                  </h3>
                  <p className="text-[11px] text-rose-300/90 mt-0.5">
                    {getSectionWhereText('voiceNote')}
                  </p>
                  <p className="text-xs text-slate-400">
                    Record directly with your microphone or upload a voice message. Background music fades down automatically while it plays.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                {!isRecordingVoice ? (
                  <button
                    type="button"
                    onClick={startVoiceRecording}
                    disabled={uploadingSoundKey === 'voiceNote'}
                    className="flex-1 sm:flex-initial min-h-[42px] px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-xs font-medium text-white inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                  >
                    <Mic className="w-3.5 h-3.5" />
                    <span>{uploadingSoundKey === 'voiceNote' ? 'Saving...' : 'Record Voice'}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={stopVoiceRecording}
                    className="flex-1 sm:flex-initial min-h-[42px] px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-xs font-medium text-white inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
                  >
                    <Square className="w-3.5 h-3.5 fill-current" />
                    <span className="tabular-nums">Stop & Save ({recMin}:{recSec})</span>
                  </button>
                )}

                <label className="flex-1 sm:flex-initial min-h-[42px] px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-medium text-white inline-flex items-center justify-center gap-1.5 cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload Audio</span>
                  <input
                    type="file"
                    accept="audio/*"
                    onChange={(e) => handleSoundUpload('voiceNote', e)}
                    className="sr-only"
                  />
                </label>

                {safeVoiceUrl && (
                  <button
                    type="button"
                    onClick={() =>
                      setConfig({
                        ...config,
                        sounds: { ...config.sounds, voiceNote: undefined },
                      })
                    }
                    className="min-h-[42px] min-w-[42px] p-2 rounded-xl border border-slate-800 text-slate-400 hover:text-red-300 flex items-center justify-center cursor-pointer"
                    title="Remove voice note"
                    aria-label="Remove voice note"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-slate-800/80 items-center">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Cassette Tape Label
                </label>
                <input
                  type="text"
                  value={config.sounds.voiceNoteLabel ?? ''}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      sounds: { ...config.sounds, voiceNoteLabel: e.target.value },
                    })
                  }
                  placeholder="e.g. A voice message from my heart"
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs sm:text-sm text-white focus:outline-none focus:border-rose-400"
                />
              </div>

              <div>
                {safeVoiceUrl ? (
                  <audio controls src={safeVoiceUrl} className="w-full h-10" />
                ) : (
                  <p className="text-xs text-slate-400">
                    No voice note recorded yet. Tap “Record Voice” or upload an MP3/M4A/WAV file.
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center shrink-0">
                  <Music className="w-5 h-5 text-rose-300" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-white">Background Music</h3>
                  <p className="text-xs text-slate-400">
                    {config.sounds.backgroundMusic
                      ? 'Custom track uploaded · Starts gently after visitor enters'
                      : 'Using built-in soft ambient musicbox pad (optional custom upload)'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={handleToggleBgPreview}
                  className="min-h-[40px] px-3 py-2 rounded-xl border border-slate-700 hover:bg-slate-800 text-xs font-medium text-slate-100 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {isBgPreviewPlaying ? (
                    <>
                      <Pause className="w-3.5 h-3.5 text-rose-300" />
                      <span>Stop</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5 text-rose-300" />
                      <span>Test Music</span>
                    </>
                  )}
                </button>

                <div className="flex items-center gap-2 text-xs text-slate-300">
                  <span>Vol</span>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={config.sounds.bgMusicVolume}
                    onChange={(e) => {
                      const nextVol = parseFloat(e.target.value);
                      soundEngine.setBgVolume(nextVol);
                      setConfig({
                        ...config,
                        sounds: {
                          ...config.sounds,
                          bgMusicVolume: nextVol,
                        },
                      });
                    }}
                    className="w-20 sm:w-24 accent-rose-400"
                  />
                </div>

                <label className="min-h-[40px] px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-medium text-white inline-flex items-center gap-1.5 cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{uploadingSoundKey === 'backgroundMusic' ? 'Uploading...' : 'Upload'}</span>
                  <input
                    type="file"
                    accept="audio/*"
                    onChange={(e) => handleSoundUpload('backgroundMusic', e)}
                    className="sr-only"
                  />
                </label>

                {config.sounds.backgroundMusic && (
                  <button
                    type="button"
                    onClick={() =>
                      setConfig({
                        ...config,
                        sounds: { ...config.sounds, backgroundMusic: undefined },
                      })
                    }
                    className="min-h-[40px] min-w-[40px] p-2 rounded-xl border border-slate-800 text-slate-400 hover:text-white flex items-center justify-center cursor-pointer"
                    title="Reset to built-in ambient pad"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4">
            {SOUND_SLOTS.map((slot) => {
              const hasCustom = Boolean(config.sounds[slot.key]);
              return (
                <div
                  key={slot.key}
                  className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 sm:p-5 flex flex-col justify-between gap-3"
                >
                  <div>
                    <h4 className="text-sm font-medium text-white">{slot.label}</h4>
                    <p className="text-xs text-slate-400 mt-0.5">{slot.hint}</p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800/80">
                    <span className="text-xs text-slate-400">
                      {hasCustom ? 'Custom audio ready' : 'Default soft chime'}
                    </span>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => soundEngine.playSlot(slot.key, config.sounds)}
                        className="min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-700 hover:bg-slate-800 text-xs text-slate-200 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Play className="w-3 h-3" />
                        <span>Test</span>
                      </button>

                      <label className="min-h-[38px] px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-white inline-flex items-center gap-1 cursor-pointer">
                        <Upload className="w-3 h-3" />
                        <span>{uploadingSoundKey === slot.key ? '...' : 'Upload'}</span>
                        <input
                          type="file"
                          accept="audio/*"
                          onChange={(e) => handleSoundUpload(slot.key, e)}
                          className="sr-only"
                        />
                      </label>

                      {hasCustom && (
                        <button
                          type="button"
                          onClick={() =>
                            setConfig({
                              ...config,
                              sounds: { ...config.sounds, [slot.key]: undefined },
                            })
                          }
                          className="min-h-[38px] min-w-[38px] p-1.5 rounded-lg text-slate-400 hover:text-white flex items-center justify-center cursor-pointer"
                          title="Reset to default chime"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Mobile Sticky Thumb-Zone Save Bar (<= 58px height) */}
      <div className="sm:hidden fixed bottom-0 inset-x-0 z-30 border-t border-slate-800/90 bg-slate-950/95 px-4 py-2 flex items-center gap-2.5 shadow-2xl">
        <button
          type="button"
          onClick={() => onPreview(buildDraftSurprise())}
          className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-200 text-xs font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Eye className="w-4 h-4" aria-hidden="true" />
          <span>Preview</span>
        </button>

        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="flex-1 min-h-[42px] px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white text-sm font-medium inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
        >
          <Save className="w-4 h-4" aria-hidden="true" />
          <span>{saving ? 'Saving...' : initialSurprise ? 'Save Changes' : 'Create Surprise'}</span>
        </button>
      </div>
    </div>
  );
}
