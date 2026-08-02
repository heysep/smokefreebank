import type { SVGProps } from 'react';

/** 24px SVG 라인 아이콘 세트 (stroke 1.8) — 이모지 대체 */
function base(props: SVGProps<SVGSVGElement>) {
  return {
    width: 24,
    height: 24,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    ...props,
  };
}

/** 저금통 */
export function PiggyIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...base(props)}>
      <path d="M4.8 12.6c0-3.3 3.2-5.6 7.2-5.6s7.2 2.3 7.2 5.6c0 1.9-1 3.5-2.6 4.5v2h-2.4l-.5-1.1a10 10 0 0 1-3.4 0l-.5 1.1H7.4v-2a5.5 5.5 0 0 1-2.6-4.5Z" />
      <path d="M9.5 4.6h5" />
      <path d="M12 4.6v2.4" />
      <circle cx="15.6" cy="11.6" r="0.3" fill="currentColor" />
      <path d="M4.8 11.5c-1 .2-1.6.8-1.6 1.8" />
    </svg>
  );
}

/** 시계(경과 시간) */
export function ClockIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...base(props)}>
      <circle cx="12" cy="12" r="8.2" />
      <path d="M12 7.6V12l3 1.8" />
    </svg>
  );
}

/** 동전(아낀 돈) */
export function CoinIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...base(props)}>
      <circle cx="12" cy="12" r="8.2" />
      <path d="M9 9.5h6M9 12h6M10.5 9.5 13 15" />
    </svg>
  );
}

/** 담배 금지 */
export function NoSmokeIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...base(props)}>
      <path d="M4 13.5h11v3H4z" />
      <path d="M17.5 13.5h2.5v3h-2.5" />
      <path d="M17 7.5c1.5 0 2.6 1.1 2.6 2.6" />
      <path d="M4.5 4.5 19.5 19.5" />
    </svg>
  );
}

/** 하트(건강) */
export function HeartIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...base(props)}>
      <path d="M12 19.2S4.6 14.7 4.6 9.7a3.9 3.9 0 0 1 7.4-1.7 3.9 3.9 0 0 1 7.4 1.7c0 5-7.4 9.5-7.4 9.5Z" />
    </svg>
  );
}

/** 체크(달성) */
export function CheckIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...base(props)}>
      <path d="m5.5 12.5 4.2 4.2 8.8-9.4" />
    </svg>
  );
}

/** 방패(충동 방어) */
export function ShieldIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...base(props)}>
      <path d="M12 3.8 5.4 6.3v5.2c0 4.2 2.8 7.2 6.6 8.7 3.8-1.5 6.6-4.5 6.6-8.7V6.3Z" />
    </svg>
  );
}

/** 선물(환산) */
export function GiftIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...base(props)}>
      <rect x="4.5" y="9" width="15" height="11" rx="1.5" />
      <path d="M4.5 12.5h15M12 9v11" />
      <path d="M12 9c-1.5 0-4.5-.6-4.5-2.7C7.5 4.9 9 4.3 10 5c1 .8 2 4 2 4s1-3.2 2-4c1-.7 2.5-.1 2.5 1.3C16.5 8.4 13.5 9 12 9Z" />
    </svg>
  );
}

/** 되감기(초기화) */
export function ResetIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...base(props)}>
      <path d="M5 12a7 7 0 1 0 2-4.9" />
      <path d="M5 4.5V8h3.5" />
    </svg>
  );
}

/** 달력(금연 달력) */
export function CalendarIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...base(props)}>
      <rect x="4" y="5" width="16" height="16" rx="2" />
      <path d="M4 10h16M8 3v4m8-4v4" />
    </svg>
  );
}
