import type { ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import type { PageAnimationId } from '../../types/surprise';

export type ResolvedPageAnimation = Exclude<PageAnimationId, 'auto'>;

interface PageTurnTransitionProps {
  children: ReactNode;
  animation?: ResolvedPageAnimation;
  className?: string;
}

export function PageTurnTransition({
  children,
  animation = 'book-flip',
  className = '',
}: PageTurnTransitionProps) {
  const shouldReduceMotion = useReducedMotion();

  if (shouldReduceMotion) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.3 }}
        className={className}
      >
        {children}
      </motion.div>
    );
  }

  if (animation === 'velvet-zoom') {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.92, filter: 'blur(8px)' }}
        animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
        exit={{ opacity: 0, scale: 1.06, filter: 'blur(8px)' }}
        transition={{ duration: 0.72, ease: [0.16, 1, 0.3, 1] }}
        className={`relative ${className}`}
      >
        {children}
      </motion.div>
    );
  }

  if (animation === 'card-peel') {
    return (
      <motion.div
        initial={{ opacity: 0, y: 48, rotate: -2.2, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, rotate: 0, scale: 1 }}
        exit={{ opacity: 0, y: -36, rotate: 2.4, scale: 0.96 }}
        transition={{ type: 'spring', stiffness: 165, damping: 20, mass: 0.9 }}
        className={`relative ${className}`}
      >
        {children}
      </motion.div>
    );
  }

  if (animation === 'curtain-slide') {
    return (
      <motion.div
        initial={{ opacity: 0, clipPath: 'inset(0 0 100% 0)', y: 18 }}
        animate={{ opacity: 1, clipPath: 'inset(0 0 0% 0)', y: 0 }}
        exit={{ opacity: 0, clipPath: 'inset(100% 0 0 0)', y: -14 }}
        transition={{ duration: 0.58, ease: [0.16, 1, 0.3, 1] }}
        className={`relative ${className}`}
      >
        {children}
      </motion.div>
    );
  }

  if (animation === 'vinyl-spin') {
    return (
      <motion.div
        initial={{ opacity: 0, x: 56, rotate: -3.2, scale: 0.94 }}
        animate={{ opacity: 1, x: 0, rotate: 0, scale: 1 }}
        exit={{ opacity: 0, x: -56, rotate: 3.2, scale: 0.94 }}
        transition={{ duration: 0.62, ease: [0.22, 1, 0.36, 1] }}
        className={`relative ${className}`}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{
        opacity: 0,
        rotateY: 22,
        scale: 0.97,
        x: 28,
      }}
      animate={{
        opacity: 1,
        rotateY: 0,
        scale: 1,
        x: 0,
      }}
      exit={{
        opacity: 0,
        rotateY: -24,
        scale: 0.96,
        x: -30,
      }}
      transition={{
        duration: 0.65,
        ease: [0.22, 1, 0.36, 1],
      }}
      className={`relative ${className}`}
      style={{
        transformPerspective: 1800,
        transformOrigin: 'left center',
      }}
    >
      {/* Animated page-fold spine shadow */}
      <motion.div
        aria-hidden="true"
        initial={{ opacity: 0.45 }}
        animate={{ opacity: 0 }}
        exit={{ opacity: 0.4 }}
        transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
        className="pointer-events-none fixed inset-0 z-30"
        style={{
          background:
            'linear-gradient(90deg, rgba(0,0,0,0.42) 0%, rgba(0,0,0,0.12) 18%, transparent 45%)',
        }}
      />
      {children}
    </motion.div>
  );
}

interface SectionMotionStageProps {
  children: ReactNode;
  animation: ResolvedPageAnimation;
  index?: number;
  className?: string;
}

export function SectionMotionStage({
  children,
  animation,
  index = 0,
  className = '',
}: SectionMotionStageProps) {
  const shouldReduceMotion = useReducedMotion();
  if (shouldReduceMotion) {
    return <div className={className}>{children}</div>;
  }

  if (animation === 'card-peel') {
    const tilt = index % 2 === 0 ? -1.4 : 1.4;
    return (
      <motion.div
        initial={{ opacity: 0, y: 34, rotate: tilt * 2.2, scale: 0.95 }}
        whileInView={{ opacity: 1, y: 0, rotate: 0, scale: 1 }}
        viewport={{ once: true, amount: 0.14 }}
        transition={{ type: 'spring', stiffness: 170, damping: 20, delay: Math.min(index * 0.05, 0.2) }}
        className={className}
      >
        {children}
      </motion.div>
    );
  }

  if (animation === 'curtain-slide') {
    return (
      <motion.div
        initial={{ opacity: 0, y: 24, clipPath: 'inset(0 0 22% 0)' }}
        whileInView={{ opacity: 1, y: 0, clipPath: 'inset(0 0 0% 0)' }}
        viewport={{ once: true, amount: 0.14 }}
        transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1], delay: Math.min(index * 0.04, 0.2) }}
        className={className}
      >
        {children}
      </motion.div>
    );
  }

  if (animation === 'vinyl-spin') {
    const fromX = index % 2 === 0 ? -28 : 28;
    return (
      <motion.div
        initial={{ opacity: 0, x: fromX, scale: 0.96 }}
        whileInView={{ opacity: 1, x: 0, scale: 1 }}
        viewport={{ once: true, amount: 0.14 }}
        transition={{ duration: 0.58, ease: [0.22, 1, 0.36, 1] }}
        className={className}
      >
        {children}
      </motion.div>
    );
  }

  if (animation === 'book-flip') {
    return (
      <motion.div
        initial={{ opacity: 0, rotateY: 10, x: 18 }}
        whileInView={{ opacity: 1, rotateY: 0, x: 0 }}
        viewport={{ once: true, amount: 0.14 }}
        transition={{ duration: 0.62, ease: [0.22, 1, 0.36, 1] }}
        style={{ transformPerspective: 1400, transformOrigin: 'left center' }}
        className={className}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95, y: 20 }}
      whileInView={{ opacity: 1, scale: 1, y: 0 }}
      viewport={{ once: true, amount: 0.14 }}
      transition={{ duration: 0.72, ease: [0.16, 1, 0.3, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
