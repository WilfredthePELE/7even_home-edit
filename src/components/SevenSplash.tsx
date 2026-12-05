/**
 * SevenSplash — Minimal sculptural "7" & circle brand reveal
 */
import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';

export default function SevenSplash({ onFinish }: { onFinish?: () => void }) {
  const [visible, setVisible] = useState(true);

  const dismiss = () => {
    setVisible(false);
  };

  useEffect(() => {
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const holdMs = reducedMotion ? 350 : 1550;

    const timer = window.setTimeout(() => {
      setVisible(false);
    }, holdMs);

    return () => window.clearTimeout(timer);
  }, []);

  return (
    <AnimatePresence onExitComplete={() => onFinish?.()}>
      {visible && (
        <motion.div
          key="seven-splash-overlay"
          role="status"
          aria-label="Loading 7even Homes"
          onClick={dismiss}
          initial={{ opacity: 1 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.015 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-[99999] flex items-center justify-center overflow-hidden select-none cursor-pointer bg-[#140409]"
          style={{
            backgroundImage:
              'radial-gradient(circle at 50% 45%, rgba(123, 30, 50, 0.42) 0%, rgba(36, 8, 17, 0.92) 48%, #0C0306 100%)',
          }}
        >
          <div className="relative w-36 h-36 sm:w-40 sm:h-40 flex items-center justify-center">
            {/* Precision Circle */}
            <motion.svg
              viewBox="0 0 160 160"
              className="absolute inset-0 w-full h-full"
              aria-hidden="true"
              initial={{ rotate: -24, opacity: 0 }}
              animate={{ rotate: 0, opacity: 1 }}
              transition={{ duration: 0.95, ease: [0.16, 1, 0.3, 1] }}
            >
              <defs>
                <linearGradient id="splashChampagne" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#F5DEB3" />
                  <stop offset="55%" stopColor="#D89D6A" />
                  <stop offset="100%" stopColor="#9B2C44" />
                </linearGradient>
              </defs>
              <motion.circle
                cx="80"
                cy="80"
                r="72"
                fill="none"
                stroke="url(#splashChampagne)"
                strokeWidth="1.5"
                strokeDasharray="452"
                initial={{ strokeDashoffset: 452 }}
                animate={{ strokeDashoffset: 0 }}
                transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
                opacity="0.85"
              />
              <circle
                cx="80"
                cy="80"
                r="62"
                fill="none"
                stroke="#E6C48A"
                strokeWidth="0.65"
                strokeDasharray="3 6"
                opacity="0.35"
              />
            </motion.svg>

            {/* Sculptural "7" */}
            <svg
              viewBox="0 0 120 120"
              className="relative w-20 h-20 sm:w-24 sm:h-24"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="sevenStrokeGrad" x1="0" y1="1" x2="1" y2="0">
                  <stop offset="0%" stopColor="#C98B98" />
                  <stop offset="50%" stopColor="#F7E7CE" />
                  <stop offset="100%" stopColor="#FFFFFF" />
                </linearGradient>
              </defs>
              <motion.path
                d="M 28 28 L 88 28 L 88 41 L 57 96 L 40 96 L 70 41 L 28 41 Z"
                fill="url(#sevenStrokeGrad)"
                initial={{ opacity: 0, scale: 0.88 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.65, delay: 0.18, ease: [0.16, 1, 0.3, 1] }}
              />
              <motion.path
                d="M 28 28 L 88 28 L 88 41 L 57 96 L 40 96 L 70 41 L 28 41 Z"
                fill="none"
                stroke="#F5DEB3"
                strokeWidth="1.5"
                strokeLinejoin="round"
                strokeDasharray="340"
                initial={{ strokeDashoffset: 340, opacity: 1 }}
                animate={{ strokeDashoffset: 0, opacity: 0.35 }}
                transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
              />
            </svg>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
