import type { SVGProps } from 'react';

export interface MoveWakeSunProps extends Omit<SVGProps<SVGSVGElement>, 'width' | 'height'> {
  size?: number;
  mood?: 'wake' | 'celebrate' | 'sleepy';
  animate?: boolean;
  label?: string;
}

export function MoveWakeSun({
  size = 64,
  mood = 'wake',
  animate = false,
  label,
  className = '',
  ...rest
}: MoveWakeSunProps) {
  const isAccessible = Boolean(label);

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 128 128"
      fill="none"
      role={isAccessible ? 'img' : undefined}
      aria-label={label}
      aria-hidden={isAccessible ? undefined : true}
      className={`${animate ? 'mw-sun-animate ' : ''}${className}`.trim()}
      {...rest}
    >
      <g transform="translate(64 64)">
        <path
          d="M0-54L9-39L25.5-47.5L26-30.5L44.5-30.5L36-15L52.5-7L38 3L49.5 17.5L31.5 19.5L34.5 37L17.5 30L12.5 47L0 33.5L-12.5 47L-17.5 30L-34.5 37L-31.5 19.5L-49.5 17.5L-38 3L-52.5-7L-36-15L-44.5-30.5L-26-30.5L-25.5-47.5L-9-39Z"
          fill="#FBBF24"
        />
        <circle cx="0" cy="0" r="28" fill="#FDE047" />
        {mood === 'sleepy' ? (
          <>
            <path d="M-14 -3C-11 0 -7 0 -4 -3" stroke="#0B0F19" strokeWidth="3.5" strokeLinecap="round" />
            <path d="M4 -3C7 0 11 0 14 -3" stroke="#0B0F19" strokeWidth="3.5" strokeLinecap="round" />
            <path d="M-7 9C-3 12 3 12 7 9" stroke="#0B0F19" strokeWidth="3.5" strokeLinecap="round" />
          </>
        ) : mood === 'celebrate' ? (
          <>
            <path d="M-15 -2C-12 -8 -7 -8 -4 -2" stroke="#0B0F19" strokeWidth="3.8" strokeLinecap="round" />
            <path d="M4 -2C7 -8 12 -8 15 -2" stroke="#0B0F19" strokeWidth="3.8" strokeLinecap="round" />
            <path
              d="M-12 7C-8 16 8 16 12 7"
              stroke="#0B0F19"
              strokeWidth="4"
              strokeLinecap="round"
            />
          </>
        ) : (
          <>
            <circle cx="-10" cy="-4" r="3.8" fill="#0B0F19" />
            <circle cx="10" cy="-4" r="3.8" fill="#0B0F19" />
            <path d="M-11 8C-7 15 7 15 11 8" stroke="#0B0F19" strokeWidth="4" strokeLinecap="round" />
          </>
        )}
      </g>
    </svg>
  );
}
