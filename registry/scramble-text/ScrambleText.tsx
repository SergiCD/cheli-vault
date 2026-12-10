import { useEffect, useRef, useState } from 'react'

/*
 * Scramble text: each letter flickers through random glyphs before it lands,
 * one after another, like a lock cracking its code. It plays when it scrolls
 * into view; give it a new `key` to play it again.
 * From the Cheli Vault row of SergiCD's portfolio, rebuilt for the library.
 */

const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%&*+-=?/<>[]{}'
/** How often the scrambled glyphs change, in milliseconds. */
const TICK = 40

interface ScrambleTextProps {
  text: string
  /** Wait before the first letter starts, in milliseconds. */
  startDelay?: number
  /** Gap between one letter starting and the next, in milliseconds. */
  letterDelay?: number
  /** Land the letters from the last to the first. */
  reverse?: boolean
  /** Tint the glyphs while they scramble (colours from --scramble-a/-b). */
  colors?: boolean
  className?: string
}

/** A glyph that looks random but is the same for one letter in one tick. */
function glyphAt(index: number, tick: number) {
  const n = Math.abs(Math.sin(index * 12.9898 + tick * 78.233) * 43758.5453)
  return GLYPHS[Math.floor((n % 1) * GLYPHS.length)]
}

export function ScrambleText({
  text,
  startDelay = 200,
  letterDelay = 60,
  reverse = false,
  colors = true,
  className,
}: ScrambleTextProps) {
  const ref = useRef<HTMLSpanElement>(null)
  // milliseconds since the animation started; null until it is in view
  const [elapsed, setElapsed] = useState<number | null>(null)
  const scramble = letterDelay * 4
  const total = startDelay + Math.max(0, text.length - 1) * letterDelay + scramble

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      queueMicrotask(() => setElapsed(Infinity))
      return
    }
    let raf = 0
    let start = 0
    let lastTick = -1
    const step = (now: number) => {
      const t = now - start
      // re-render only once per tick, not every frame
      const tick = Math.floor(t / TICK)
      if (tick !== lastTick) {
        lastTick = tick
        setElapsed(Math.min(t, total))
      }
      if (t < total) raf = requestAnimationFrame(step)
    }
    const watcher = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        watcher.disconnect()
        start = performance.now()
        raf = requestAnimationFrame(step)
      },
      { threshold: 0.1 },
    )
    watcher.observe(el)
    return () => {
      watcher.disconnect()
      cancelAnimationFrame(raf)
    }
  }, [total])

  const tick = Math.floor((elapsed ?? 0) / TICK)

  return (
    <span ref={ref} className={['scramble', className].filter(Boolean).join(' ')} aria-label={text}>
      {/* the finished text, invisible, holds the width so nothing jumps */}
      <span className="scramble-size" aria-hidden="true">
        {text}
      </span>
      <span className="scramble-live" aria-hidden="true">
        {Array.from(text).map((char, index) => {
          const order = reverse ? text.length - 1 - index : index
          const local = (elapsed ?? -1) - startDelay - order * letterDelay
          if (char === ' ') return <span key={index}> </span>
          // not started: keep its place, invisible, so nothing shifts
          if (elapsed === null || local < 0)
            return (
              <span key={index} className="scramble-wait">
                {char}
              </span>
            )
          if (local < scramble) {
            const late = local >= scramble / 2
            return (
              <span key={index} className="scramble-glyph" data-tone={colors ? (late ? 'b' : 'a') : undefined}>
                {glyphAt(index, tick)}
              </span>
            )
          }
          return (
            <span key={index} className="scramble-done">
              {char}
            </span>
          )
        })}
      </span>
    </span>
  )
}
