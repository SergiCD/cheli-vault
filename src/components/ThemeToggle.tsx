import { useEffect, useState } from 'react'
import type { MouseEvent } from 'react'
import { flushSync } from 'react-dom'

type Theme = 'light' | 'dark'

const dark = () => window.matchMedia('(prefers-color-scheme: dark)')

/** The theme in force: the visitor's pick if any (set early in index.html), else the system's. */
function currentTheme(): Theme {
  const picked = document.documentElement.dataset.theme
  if (picked === 'light' || picked === 'dark') return picked
  return dark().matches ? 'dark' : 'light'
}

/**
 * Switches between light and dark. The choice is saved, so it holds on the
 * next visit; until the visitor picks one, the page follows the system. The
 * new theme spreads from the button in a circle, and the icon turns from sun
 * to moon.
 */
export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>(currentTheme)

  // Follow the system while the visitor has not picked a theme.
  useEffect(() => {
    const query = dark()
    const onChange = () => setTheme(currentTheme())
    query.addEventListener('change', onChange)
    return () => query.removeEventListener('change', onChange)
  }, [])

  const toggle = (event: MouseEvent<HTMLButtonElement>) => {
    const next: Theme = theme === 'dark' ? 'light' : 'dark'
    const apply = () => {
      document.documentElement.dataset.theme = next
      try {
        localStorage.setItem('theme', next)
      } catch {
        /* private mode: the choice lasts until the page closes */
      }
      flushSync(() => setTheme(next))
    }

    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (calm || !document.startViewTransition) {
      apply()
      return
    }

    // The new theme spreads from the button until it covers the farthest corner.
    const box = event.currentTarget.getBoundingClientRect()
    const x = box.left + box.width / 2
    const y = box.top + box.height / 2
    const reach = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
    void document.startViewTransition(apply).ready.then(() => {
      document.documentElement.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${reach}px at ${x}px ${y}px)`] },
        { duration: 650, easing: 'cubic-bezier(0.5, 0, 0.15, 1)', pseudoElement: '::view-transition-new(root)' },
      )
    })
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
      title={theme === 'dark' ? 'Modo claro' : 'Modo oscuro'}
      className="theme-toggle fixed top-3 right-3 z-40 grid size-10 place-items-center rounded-full bg-tile text-ink backdrop-blur-md focus-visible:ring-2 focus-visible:ring-ink/20 focus-visible:outline-none sm:top-5 sm:right-5"
    >
      <SunMoon moon={theme === 'light'} />
    </button>
  )
}

const RAYS = [0, 45, 90, 135, 180, 225, 270, 315]

/**
 * One drawing that is both icons: the sun's disc grows into a full moon and a
 * shadow slides across it to leave a crescent, while the rays draw in. It
 * shows the theme you would switch to.
 */
function SunMoon({ moon }: { moon: boolean }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="theme-icon"
      data-moon={moon || undefined}
    >
      <mask id="theme-shadow">
        <rect width="24" height="24" fill="white" />
        <circle className="theme-shadow" cx="12" cy="12" r="9" fill="black" />
      </mask>
      <circle className="theme-disc" cx="12" cy="12" r="9" fill="currentColor" mask="url(#theme-shadow)" />
      <g className="theme-rays" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
        {RAYS.map((turn) => (
          <path key={turn} d="M12 1.5v2.5" transform={`rotate(${turn} 12 12)`} />
        ))}
      </g>
    </svg>
  )
}
