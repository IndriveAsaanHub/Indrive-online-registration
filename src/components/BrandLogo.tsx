import React from 'react';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  variant?: 'dark' | 'light';
  className?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  size = 'md',
  variant = 'dark',
  className = '',
}) => {
  const dimensions =
    size === 'sm' ? 'w-9 h-9' : size === 'lg' ? 'w-12 h-12' : 'w-10 h-10';

  const bgFill = variant === 'light' ? '#C0F11C' : '#141414';
  const badgeFill = variant === 'light' ? '#141414' : '#C0F11C';
  const textFill = variant === 'light' ? '#C0F11C' : '#141414';
  const laneStroke = variant === 'light' ? '#141414' : '#C0F11C';

  return (
    <div className={`relative inline-flex items-center justify-center shrink-0 ${dimensions} ${className}`}>
      <svg
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full drop-shadow-sm"
        aria-label="inDrive AsaanHub IAH Logo"
      >
        <rect width="64" height="64" rx="16" fill={bgFill} />
        <rect
          x="2.5"
          y="2.5"
          width="59"
          height="59"
          rx="13.5"
          stroke={laneStroke}
          strokeOpacity="0.28"
          strokeWidth="1.5"
        />
        <path
          d="M11 48C21 37 43 37 53 48"
          stroke={laneStroke}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeDasharray="4 4"
          strokeOpacity="0.65"
        />
        <path
          d="M15 54C24 45 40 45 49 54"
          stroke={laneStroke}
          strokeWidth="2"
          strokeLinecap="round"
          strokeOpacity="0.32"
        />
        <rect x="8" y="13" width="48" height="27" rx="8" fill={badgeFill} />
        <text
          x="32"
          y="32"
          textAnchor="middle"
          fontFamily="Plus Jakarta Sans, system-ui, sans-serif"
          fontWeight="800"
          fontSize="16"
          letterSpacing="-0.5"
          fill={textFill}
        >
          IAH
        </text>
      </svg>
    </div>
  );
};
