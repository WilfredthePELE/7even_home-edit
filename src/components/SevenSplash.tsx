/**
 * SevenSplash — Exact animation from 7-splash-screen project
 * SVG-based drawing animation with neon glow, dual-rise mode
 */
import { useEffect, useState } from 'react';

const SEVEN_GEOMETRY = {
  viewBox: '0 0 800 800',
  closedPath: 'M 160 110 L 640 110 L 640 240 L 435 690 L 245 690 L 465 225 L 305 225 L 305 300 L 160 300 Z',
  rightBranchPath: 'M 340 690 L 435 690 L 640 240 L 640 110 L 400 110',
  leftBranchPath: 'M 340 690 L 245 690 L 465 225 L 305 225 L 305 300 L 160 300 L 160 110 L 400 110',
};

export default function SevenSplash({ onFinish }: { onFinish?: () => void }) {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setVisible(false);
      onFinish?.();
    }, 3000);
    return () => clearTimeout(timer);
  }, [onFinish]);

  if (!visible) return null;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 99999,
        background: '#fff',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: "'Plus Jakarta Sans', 'DM Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
        transition: 'opacity 0.5s ease-out',
      }}
    >
      <style>{`
        @keyframes strokeDrawPath {
          0% { stroke-dashoffset: 1000; opacity: 0; }
          6% { opacity: 1; }
          65% { stroke-dashoffset: 0; opacity: 1; }
          85% { stroke-dashoffset: 0; opacity: 1; }
          96% { stroke-dashoffset: 0; opacity: 0; }
          100% { stroke-dashoffset: 1000; opacity: 0; }
        }
        @keyframes pulseFlash {
          0%, 63% { opacity: 0; transform: scale(0.6); }
          68% { opacity: 0.95; transform: scale(1.4); }
          78% { opacity: 0; transform: scale(2.2); }
          100% { opacity: 0; }
        }
        @keyframes ambientPulse {
          0%, 100% { opacity: 0.03; }
          50% { opacity: 0.12; }
        }
      `}</style>

      <div style={{ width: 280, height: 280, position: 'relative' }}>
        <svg
          viewBox={SEVEN_GEOMETRY.viewBox}
          style={{ width: '100%', height: '100%', overflow: 'visible' }}
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <linearGradient id="sevenGradient" x1="0" y1="1" x2="0" y2="0">
              <stop offset="0%" stopColor="#7B1E32" />
              <stop offset="35%" stopColor="#9B2C44" />
              <stop offset="70%" stopColor="#D88A99" />
              <stop offset="100%" stopColor="#E2A3AF" />
            </linearGradient>

            <filter id="neonGlow" x="-25%" y="-25%" width="150%" height="150%">
              <feGaussianBlur stdDeviation="3.5" result="blur1" />
              <feGaussianBlur stdDeviation="8" result="blur2" />
              <feMerge>
                <feMergeNode in="blur2" opacity="0.25" />
                <feMergeNode in="blur1" opacity="0.5" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>

            <filter id="sparkGlow" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="3.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Ghost guide */}
          <path
            d={SEVEN_GEOMETRY.closedPath}
            fill="none"
            stroke="#9B2C44"
            strokeWidth={4}
            strokeLinejoin="miter"
            strokeMiterlimit="6"
            opacity="0.05"
          />

          {/* Dual-rise group */}
          <g filter="url(#neonGlow)">
            {/* Glow underlayer - right */}
            <path
              d={SEVEN_GEOMETRY.rightBranchPath}
              pathLength="1000"
              fill="none"
              stroke="url(#sevenGradient)"
              strokeWidth={9}
              strokeLinecap="round"
              strokeLinejoin="miter"
              strokeMiterlimit="6"
              opacity="0.22"
              style={{
                strokeDasharray: '1000',
                animation: 'strokeDrawPath 2.5s cubic-bezier(0.4, 0, 0.2, 1) infinite',
              }}
            />

            {/* Glow underlayer - left */}
            <path
              d={SEVEN_GEOMETRY.leftBranchPath}
              pathLength="1000"
              fill="none"
              stroke="url(#sevenGradient)"
              strokeWidth={9}
              strokeLinecap="round"
              strokeLinejoin="miter"
              strokeMiterlimit="6"
              opacity="0.22"
              style={{
                strokeDasharray: '1000',
                animation: 'strokeDrawPath 2.5s cubic-bezier(0.4, 0, 0.2, 1) infinite',
              }}
            />

            {/* Crisp foreground - right */}
            <path
              d={SEVEN_GEOMETRY.rightBranchPath}
              pathLength="1000"
              fill="none"
              stroke="url(#sevenGradient)"
              strokeWidth={6}
              strokeLinecap="round"
              strokeLinejoin="miter"
              strokeMiterlimit="6"
              style={{
                strokeDasharray: '1000',
                animation: 'strokeDrawPath 2.5s cubic-bezier(0.4, 0, 0.2, 1) infinite',
              }}
            />

            {/* Crisp foreground - left */}
            <path
              d={SEVEN_GEOMETRY.leftBranchPath}
              pathLength="1000"
              fill="none"
              stroke="url(#sevenGradient)"
              strokeWidth={6}
              strokeLinecap="round"
              strokeLinejoin="miter"
              strokeMiterlimit="6"
              style={{
                strokeDasharray: '1000',
                animation: 'strokeDrawPath 2.5s cubic-bezier(0.4, 0, 0.2, 1) infinite',
              }}
            />

            {/* Convergence flash */}
            <circle
              cx="400"
              cy="110"
              r="8"
              fill="#FFD54F"
              filter="url(#sparkGlow)"
              style={{
                transformOrigin: '400px 110px',
                animation: 'pulseFlash 2.5s ease-out infinite',
              }}
            />
          </g>

          {/* Ambient fill */}
          <path
            d={SEVEN_GEOMETRY.closedPath}
            fill="url(#sevenGradient)"
            style={{
              animation: 'ambientPulse 2.5s ease-in-out infinite',
            }}
          />
        </svg>
      </div>

      {/* Status text */}
      <div
        style={{
          marginTop: 24,
          fontSize: 11,
          fontWeight: 600,
          letterSpacing: '0.25em',
          textTransform: 'uppercase',
          color: '#999',
        }}
      >
        Loading 7even Homes
      </div>

      {/* Progress bar */}
      <div
        style={{
          marginTop: 16,
          width: 200,
          height: 3,
          background: '#f0f0f0',
          borderRadius: 2,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            height: '100%',
            background: 'linear-gradient(to right, #7B1E32, #D88A99)',
            borderRadius: 2,
            animation: 'progress 2.5s cubic-bezier(0.4, 0, 0.2, 1) infinite',
          }}
        />
      </div>

      <style>{`
        @keyframes progress {
          0% { width: 0%; }
          65% { width: 100%; }
          85% { width: 100%; }
          100% { width: 0%; }
        }
      `}</style>
    </div>
  );
}
