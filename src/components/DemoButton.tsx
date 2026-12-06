import { MousePointer2, Play, Square } from 'lucide-react'
import { type RefObject, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { DemoStep } from '@registry/types'
import { type CursorState, playDemo } from '@/lib/demo'

interface DemoButtonProps {
  /** The element that wraps the live component. */
  target: RefObject<HTMLElement | null>
  steps: readonly DemoStep[]
  name: string
  className?: string
}

/**
 * A play button that shows what a component does: a mouse cursor glides in
 * and uses it. Press again to stop. The cursor is drawn above the page and
 * lets clicks through, so it never gets in the way of the real one.
 */
export function DemoButton({ target, steps, name, className = '' }: DemoButtonProps) {
  const [cursor, setCursor] = useState<CursorState | null>(null)
  const [playing, setPlaying] = useState(false)
  const controller = useRef<AbortController | null>(null)

  // Leaving the page stops the demo.
  useEffect(() => () => controller.current?.abort(), [])

  const toggle = () => {
    if (controller.current) {
      controller.current.abort()
      return
    }
    const root = target.current
    if (!root) return
    const current = new AbortController()
    controller.current = current
    setPlaying(true)
    void playDemo(root, steps, setCursor, current.signal).finally(() => {
      controller.current = null
      setPlaying(false)
    })
  }

  return (
    <>
      <button
        type="button"
        onClick={toggle}
        aria-pressed={playing}
        aria-label={playing ? `Parar la demo de ${name}` : `Ver la demo de ${name}`}
        title={playing ? 'Parar' : 'Ver demo'}
        className={`grid size-9 place-items-center rounded-full bg-canvas text-ink shadow-sm transition-transform hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-ink/20 focus-visible:outline-none ${className}`}
      >
        {playing ? (
          <Square size={14} fill="currentColor" aria-hidden="true" />
        ) : (
          <Play size={15} fill="currentColor" aria-hidden="true" className="translate-x-px" />
        )}
      </button>
      {cursor &&
        createPortal(
          <div
            aria-hidden="true"
            className="pointer-events-none fixed top-0 left-0 z-50"
            style={{ transform: `translate(${cursor.x - 3}px, ${cursor.y - 2}px)` }}
          >
            <MousePointer2
              size={26}
              strokeWidth={1.5}
              className="fill-ink text-canvas drop-shadow-md transition-transform duration-100"
              style={{ transform: cursor.pressed ? 'scale(0.85)' : undefined, transformOrigin: '3px 2px' }}
            />
          </div>,
          document.body,
        )}
    </>
  )
}
