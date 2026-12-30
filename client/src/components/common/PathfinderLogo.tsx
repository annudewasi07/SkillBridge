import React from 'react';

interface PathfinderLogoProps {
  className?: string;
  size?: number;
  showText?: boolean;
  textClassName?: string;
  subtitle?: string;
}

export const PathfinderLogo: React.FC<PathfinderLogoProps> = ({
  className = '',
  size = 36,
  showText = false,
  textClassName = 'text-xl font-extrabold text-[#0c1e3d]',
  subtitle
}) => {
  return (
    <div className={`inline-flex items-center gap-3 ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 128 128"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label="SkillBridge graduation cap"
        className="shrink-0 drop-shadow-sm transition-transform duration-200 hover:scale-105"
      >
        <defs>
          <linearGradient id="pathfinder-cap-board" x1="20" y1="18" x2="104" y2="68" gradientUnits="userSpaceOnUse">
            <stop stopColor="#70DDF2" />
            <stop offset="0.42" stopColor="#278FE7" />
            <stop offset="1" stopColor="#17458F" />
          </linearGradient>
          <linearGradient id="pathfinder-cap-crown" x1="40" y1="55" x2="88" y2="104" gradientUnits="userSpaceOnUse">
            <stop stopColor="#3C99E5" />
            <stop offset="0.52" stopColor="#1769C0" />
            <stop offset="1" stopColor="#12366F" />
          </linearGradient>
          <linearGradient id="pathfinder-cap-tassel" x1="106" y1="42" x2="119" y2="91" gradientUnits="userSpaceOnUse">
            <stop stopColor="#FFF0B3" />
            <stop offset="0.5" stopColor="#F6B94E" />
            <stop offset="1" stopColor="#D98231" />
          </linearGradient>
          <filter id="pathfinder-cap-shadow" x="2" y="7" width="124" height="116" filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
            <feDropShadow dx="0" dy="4" stdDeviation="3.5" floodColor="#123D73" floodOpacity="0.26" />
          </filter>
        </defs>
        <g filter="url(#pathfinder-cap-shadow)">
          {/* Crown of the cap, visible beneath the beveled mortarboard. */}
          <path d="M33 50L64 65L95 50V77C95 90 81 100 64 100C47 100 33 90 33 77V50Z" fill="#0F3979" opacity="0.5" transform="translate(0 3)" />
          <path d="M34 49L64 64L94 49V76C94 88 81 97 64 97C47 97 34 88 34 76V49Z" fill="url(#pathfinder-cap-crown)" stroke="#B7E8FF" strokeWidth="1.5" />
          <path d="M39 73C51 81 77 81 89 73" stroke="#7EDBED" strokeOpacity="0.75" strokeWidth="2" strokeLinecap="round" />

          {/* Soft cast edge and glossy top face. */}
          <path d="M64 12L119 39L64 68L9 39L64 12Z" fill="#102F68" opacity="0.44" transform="translate(0 4)" />
          <path d="M64 9L119 36L64 64L9 36L64 9Z" fill="url(#pathfinder-cap-board)" stroke="#E1F9FF" strokeWidth="1.7" strokeLinejoin="round" />
          <path d="M64 11L64 63L11 36L64 11Z" fill="#0B4B9B" fillOpacity="0.16" />
          <path d="M64 11L116 36L64 62V11Z" fill="#7CE2F0" fillOpacity="0.12" />
          <path d="M24 36L64 55L104 36" stroke="#FFFFFF" strokeOpacity="0.54" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M27 32L56 18" stroke="#FFFFFF" strokeOpacity="0.5" strokeWidth="2.2" strokeLinecap="round" />

          {/* Fine gold tassel adds a warm premium accent. */}
          <path d="M116 37C121 51 120 60 115 68" stroke="#FFF3CC" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M116 39C120 52 119 60 114 68" stroke="url(#pathfinder-cap-tassel)" strokeWidth="2.1" strokeLinecap="round" />
          <path d="M115 66L115 86M110 68L111 84M120 67L119 83" stroke="url(#pathfinder-cap-tassel)" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="115" cy="66" r="3.1" fill="#FFF2C3" stroke="#D89339" strokeWidth="0.8" />
        </g>
      </svg>

      {showText && (
        <div className="flex flex-col">
          <span className={textClassName}>
            Skill<span className="text-cyan-600 font-extrabold">Bridge</span>
          </span>
          {subtitle && (
            <span className="text-[10px] tracking-widest uppercase font-semibold text-blue-500 -mt-1">
              {subtitle}
            </span>
          )}
        </div>
      )}
    </div>
  );
};
