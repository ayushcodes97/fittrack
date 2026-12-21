import { useId } from 'react'

/** Glossy single water drop used for water-intake branding. */
export function WaterDropIcon({ size = 24, className = '' }: { size?: number; className?: string }) {
  const gradientId = `ft-water-drop-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient id={gradientId} x1="12" y1="2.5" x2="12" y2="22" gradientUnits="userSpaceOnUse">
          <stop stopColor="#8bd0ff" />
          <stop offset="0.55" stopColor="#45a3e8" />
          <stop offset="1" stopColor="var(--color-water)" />
        </linearGradient>
      </defs>
      <path
        d="M12 2.6c-.31 0-.6.15-.8.4C8.5 6.55 5.1 11.1 5.1 14.85a6.9 6.9 0 0 0 13.8 0c0-3.75-3.4-8.3-6.1-11.85a1.02 1.02 0 0 0-.8-.4Z"
        fill={`url(#${gradientId})`}
      />
      <path
        d="M8.85 14.85a3.15 3.15 0 0 0 2.45 3.07"
        stroke="white"
        strokeOpacity="0.8"
        strokeWidth="1.35"
        strokeLinecap="round"
      />
    </svg>
  )
}
