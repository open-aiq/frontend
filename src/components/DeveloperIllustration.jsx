import { cn } from '@/lib/utils'

// DeveloperIllustration is the docs roadmap's developer at a laptop
// (docs/src/components/RoadmapPersona.astro, persona "dev"). Decorative only.
// It holds still under prefers-reduced-motion.
export function DeveloperIllustration({ className }) {
  return (
    <svg
      viewBox="0 0 240 180"
      className={cn(
        'h-auto w-48 [--hair:#4a3426] [--skin:#e8c39e] dark:[--hair:#2a1d10] dark:[--skin:#d9b18a]',
        className,
      )}
      aria-hidden="true"
    >
      <ellipse
        cx="120"
        cy="160"
        rx="96"
        ry="10"
        fill="var(--ground)"
      />
      {/* Desk and chair */}
      <rect
        x="52"
        y="118"
        width="160"
        height="8"
        rx="4"
        fill="var(--wood)"
      />
      <path
        d="M66 126v32M198 126v32M30 96v34h34M40 130v28M58 130v28"
        fill="none"
        stroke="var(--wood)"
        strokeWidth="4"
        strokeLinecap="round"
      />
      {/* Person */}
      <path
        d="M34 128c0-26 6-44 22-44s20 18 20 44z"
        fill="var(--primary)"
      />
      <circle
        cx="56"
        cy="64"
        r="15"
        fill="var(--skin)"
      />
      <path
        d="M41 62c0-11 7-17 15-17s16 5 16 15c-6-5-17-6-31 2z"
        fill="var(--hair)"
      />
      <path
        d="M66 96c10 8 22 14 40 16"
        fill="none"
        stroke="var(--skin)"
        strokeWidth="8"
        strokeLinecap="round"
      />
      {/* Laptop */}
      <path
        d="M100 116h62l-6-6h-50zM146 110l12-46 6 2-11 44z"
        fill="var(--ink)"
        opacity="0.85"
      />
      {/* Dev board with a softly glowing light */}
      <rect
        x="168"
        y="106"
        width="34"
        height="12"
        rx="2"
        fill="var(--sage)"
      />
      <rect
        x="176"
        y="109"
        width="10"
        height="6"
        rx="1"
        fill="var(--ink)"
        opacity="0.7"
      />
      <circle
        cx="195"
        cy="112"
        r="2.5"
        fill="var(--highlight)"
        className="animate-glow"
      />
      {/* Floating code bubble */}
      <g
        className="animate-float"
        style={{ transformBox: 'fill-box' }}
      >
        <rect
          x="112"
          y="22"
          width="56"
          height="30"
          rx="10"
          fill="var(--sand)"
          stroke="var(--wood)"
          strokeWidth="1.5"
        />
        <path
          d="M130 30l-7 7 7 7M150 30l7 7-7 7M143 29l-6 16"
          fill="none"
          stroke="var(--primary)"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  )
}
