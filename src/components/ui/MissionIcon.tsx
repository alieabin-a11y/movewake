import type { MissionType } from '../../types/alarm';

export type MissionIconType = MissionType | 'emergency';

export interface MissionIconProps {
  type: MissionIconType;
  size?: number;
  className?: string;
}

export function MissionIcon({ type, size = 20, className = '' }: MissionIconProps) {
  const shared = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 2.2,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true as const,
    className,
  };

  switch (type) {
    case 'dance':
      return (
        <svg {...shared}>
          <circle cx="12" cy="4.5" r="2" />
          <path d="M5 7.5L9.5 10.5L14.5 9.5L19 5.5" />
          <path d="M12 10V15.5" />
          <path d="M12 15.5L8 20.5" />
          <path d="M12 15.5L16.5 19.5" />
        </svg>
      );
    case 'squat':
      return (
        <svg {...shared}>
          <circle cx="12" cy="5.5" r="2" />
          <path d="M7 10.5H17" />
          <path d="M12 8.5V13.5" />
          <path d="M12 13.5L8.5 16L9.5 20.5" />
          <path d="M12 13.5L15.5 16L14.5 20.5" />
        </svg>
      );
    case 'jumping_jack':
      return (
        <svg {...shared}>
          <circle cx="12" cy="4.5" r="2" />
          <path d="M6.5 4.5L12 9.5L17.5 4.5" />
          <path d="M12 9.5V15" />
          <path d="M12 15L7 20.5" />
          <path d="M12 15L17 20.5" />
        </svg>
      );
    case 'pose_target':
      return (
        <svg {...shared}>
          <circle cx="12" cy="5" r="2" />
          <path d="M4.5 10.5H19.5" />
          <path d="M12 9V16" />
          <path d="M12 16L9 20.5" />
          <path d="M12 16L15 20.5" />
        </svg>
      );
    case 'emergency':
      return (
        <svg {...shared}>
          <rect x="4" y="4" width="16" height="16" rx="3" />
          <path d="M8.5 9.5H11.5M10 8V11" />
          <path d="M13.5 14.5H16.5" />
          <path d="M8.5 14.5L11.5 14.5" />
        </svg>
      );
  }
}
