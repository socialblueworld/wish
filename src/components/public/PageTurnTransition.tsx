import type { ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';

interface PageTurnTransitionProps {
  children: ReactNode;
  className?: string;
}

export function PageTurnTransition({
  children,
  className = '',
}: PageTurnTransitionProps) {
  const shouldReduceMotion = useReducedMotion();

  if (shouldReduceMotion) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.35 }}
        className={className}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{
        opacity: 0,
        rotateY: 16,
        scale: 0.97,
        x: 26,
      }}
      animate={{
        opacity: 1,
        rotateY: 0,
        scale: 1,
        x: 0,
      }}
      exit={{
        opacity: 0,
        rotateY: -18,
        scale: 0.96,
        x: -28,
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
