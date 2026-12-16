import { Clock, HeartOff, Lock } from 'lucide-react';
import { motion } from 'motion/react';

interface UnavailableSurpriseProps {
  reason?: 'unavailable' | 'expired' | 'limit_reached';
}

export function UnavailableSurprise({ reason = 'unavailable' }: UnavailableSurpriseProps) {
  const isExpired = reason === 'expired';
  const isLimitReached = reason === 'limit_reached';

  const Icon = isExpired ? Clock : isLimitReached ? Lock : HeartOff;
  const heading = isExpired
    ? 'This Surprise Link Has Expired'
    : isLimitReached
      ? 'This Surprise Has Already Been Opened'
      : 'This Surprise Is Currently Unavailable';
  const body = isExpired
    ? 'The scheduled active window set by its creator has ended, so this keepsake is now closed.'
    : isLimitReached
      ? 'This surprise reached the maximum number of opens allowed by its creator.'
      : 'The link you opened may have expired, been paused by its creator, or does not exist yet.';

  return (
    <div
      className="min-h-screen w-full flex items-center justify-center p-6 text-center"
      style={{
        background:
          'radial-gradient(circle at 30% 20%, #3a142a 0%, #1d0916 55%, #0e040b 100%)',
        color: '#fff5f8',
      }}
    >
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        className="max-w-md w-full rounded-3xl p-8 sm:p-10 border border-pink-200/20 bg-black/30 backdrop-blur-md shadow-2xl"
      >
        <div className="w-14 h-14 mx-auto mb-5 rounded-2xl bg-rose-500/15 border border-rose-300/25 flex items-center justify-center">
          <Icon className="w-7 h-7 text-rose-300" aria-hidden="true" />
        </div>
        <h1 className="font-serif text-2xl sm:text-3xl font-semibold mb-3 text-balance">
          {heading}
        </h1>
        <p className="text-sm sm:text-base text-rose-100/80 leading-relaxed">
          {body}
        </p>
      </motion.div>
    </div>
  );
}
