import { Link } from '@tanstack/react-router'

/** The vault's dial, as in the site icon; round when it has to turn. */
export function Dial({ size = 28, round = false }: { size?: number; round?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <rect width="64" height="64" rx={round ? 32 : 18} className="fill-ink" />
      <g className="stroke-canvas" strokeWidth="4" strokeLinecap="round">
        <circle cx="32" cy="32" r="15" />
        <path d="M32 17v6M32 41v6M17 32h6M41 32h6" />
      </g>
      <circle cx="32" cy="32" r="5" className="fill-accent" />
    </svg>
  )
}

/** The dial and the name, leading home. */
export function Brand() {
  return (
    <Link
      to="/"
      translate="no"
      className="inline-flex items-center gap-2.5 rounded-full pr-2 font-semibold tracking-tight focus-visible:ring-2 focus-visible:ring-ink/20 focus-visible:outline-none"
    >
      <Dial />
      Cheli Vault
    </Link>
  )
}
