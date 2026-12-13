import React, { useState } from 'react';
import { motion } from 'motion/react';

interface BiohazardMarkProps {
  className?: string;
  animated?: boolean;
}

/**
 * Brand-new machined Biohazard Containment Emblem with integrated "АВИ" monogram.
 */
export function BiohazardMark({ className = 'w-9 h-9', animated = false }: BiohazardMarkProps) {
  return (
    <motion.svg
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${className} shrink-0`}
      aria-hidden="true"
      whileHover={animated ? { rotate: 15, scale: 1.04 } : undefined}
      transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
    >
      {/* Outer Containment Shield */}
      <circle cx="60" cy="60" r="56" fill="#0B0D12" stroke="#222834" strokeWidth="2.5" />
      <circle
        cx="60"
        cy="60"
        r="50"
        stroke="#B8F21A"
        strokeOpacity="0.45"
        strokeWidth="1.5"
        strokeDasharray="16 8"
      />

      {/* Symmetrical Biohazard Trefoil Blades */}
      <g>
        {/* Top Blade */}
        <path
          d="M60 15C48.5 15 39.2 24.1 39.2 35.4C39.2 42.1 42.4 48.1 47.4 51.8C45.7 48.9 45.2 45.2 46.8 41.5C49.3 35.7 54.4 32.5 60 32.5C65.6 32.5 70.7 35.7 73.2 41.5C74.8 45.2 74.3 48.9 72.6 51.8C77.6 48.1 80.8 42.1 80.8 35.4C80.8 24.1 71.5 15 60 15Z"
          fill="#B8F21A"
        />
        {/* Bottom-Left Blade */}
        <path
          d="M20.9 82.6C26.7 92.5 39.2 95.9 49.1 90.2C54.9 86.9 58.6 81.2 59.3 74.9C57.6 77.9 54.7 80.1 50.8 80.7C44.6 81.6 39.1 78.7 36.4 73.9C33.6 69.1 33.9 63.1 37.6 58.2C40.1 54.9 43.4 53.3 46.8 53.3C41.1 51.0 34.4 51.3 28.6 54.6C18.7 60.4 15.2 72.8 20.9 82.6Z"
          fill="#B8F21A"
        />
        {/* Bottom-Right Blade */}
        <path
          d="M99.1 82.6C104.8 72.8 101.3 60.4 91.4 54.6C85.6 51.3 78.9 51.0 73.2 53.3C76.6 53.3 79.9 54.9 82.4 58.2C86.1 63.1 86.4 69.1 83.6 73.9C80.9 78.7 75.4 81.6 69.2 80.7C65.3 80.1 62.4 77.9 60.7 74.9C61.4 81.2 65.1 86.9 70.9 90.2C80.8 95.9 93.3 92.5 99.1 82.6Z"
          fill="#B8F21A"
        />
      </g>

      {/* Center Hex Core + Monogram */}
      <polygon
        points="60,42 75.5,51 75.5,69 60,78 44.5,69 44.5,51"
        fill="#060709"
        stroke="#B8F21A"
        strokeWidth="2.4"
      />
      <text
        x="60"
        y="64"
        textAnchor="middle"
        fill="#EEF1F6"
        fontFamily="Chakra Petch, sans-serif"
        fontWeight="700"
        fontSize="12.5"
        letterSpacing="1"
      >
        АВИ
      </text>
    </motion.svg>
  );
}

interface MediaImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export function MediaImage({ src, alt, className = '', fallbackLabel }: MediaImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-[#0B0D12] border border-white/10 text-[#B8F21A] select-none ${className}`}
      >
        <BiohazardMark className="w-8 h-8" />
        {fallbackLabel ? (
          <span className="mt-1 text-[10px] font-mono text-[#9AA0A6] truncate max-w-[90%]">
            {fallbackLabel}
          </span>
        ) : null}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
