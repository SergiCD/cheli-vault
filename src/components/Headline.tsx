import { Fragment, useEffect, useRef } from 'react'
import { IMPACT, bounce, keyframes, stretch, weigh } from '@/lib/verbs'
import type { Move } from '@/lib/verbs'

const WORDS = ['Componentes', 'de', 'React', 'que']
const BOUNCING = [...'rebotan']

const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Plays a movement on an element, unless it is still busy with the last one. */
function play(element: Element, move: Move, delay = 0) {
  if (calm() || element.getAnimations().length > 0) return
  element.animate(keyframes(move), { duration: move.duration * 1000, delay: delay * 1000 })
}

/**
 * The home page's headline, where each verb does what it says: one drops and
 * shakes the rest of the line, one bounces letter by letter, one stretches.
 * They play once on arrival, and again when you touch them.
 */
export function Headline() {
  const line = useRef<HTMLSpanElement>(null)
  const heavy = useRef<HTMLSpanElement>(null)
  const bouncy = useRef<HTMLSpanElement>(null)
  const elastic = useRef<HTMLSpanElement>(null)

  const drop = () => {
    if (!heavy.current || !line.current) return
    // The blow travels along the line: the nearest words jump first and highest.
    const centre = heavy.current.getBoundingClientRect()
    const loose = [...line.current.querySelectorAll('[data-loose]')].map((word) => {
      const box = word.getBoundingClientRect()
      return { word, away: Math.hypot(box.left - centre.left, box.top - centre.top) / innerWidth }
    })
    play(heavy.current, weigh())
    for (const { word, away } of loose) play(word, bounce(0.1 * Math.exp(-1.6 * away)), IMPACT + away * 0.12)
  }
  const hop = () => [...(bouncy.current?.children ?? [])].forEach((letter, i) => play(letter, bounce(), i * 0.045))
  const pull = () => elastic.current && play(elastic.current, stretch())

  useEffect(() => {
    const timers = [setTimeout(drop, 700), setTimeout(hop, 1500), setTimeout(pull, 2500)]
    return () => timers.forEach(clearTimeout)
  }, [])

  return (
    <h1 className="mx-auto max-w-[11em] text-[clamp(2.75rem,8.6vw,8.75rem)] leading-[0.98] font-semibold tracking-[-0.05em] text-balance">
      <span className="sr-only">Componentes de React que pesan, rebotan y se estiran.</span>
      <span ref={line} aria-hidden="true" className="select-none">
        {WORDS.map((word) => (
          <Fragment key={word}>
            <span data-loose="" className="inline-block origin-bottom">
              {word}
            </span>{' '}
          </Fragment>
        ))}
        <span className="inline-block" onPointerEnter={drop} onClick={drop}>
          <span ref={heavy} className="inline-block origin-bottom">
            pesan,
          </span>
        </span>{' '}
        <span ref={bouncy} className="inline-block" onPointerEnter={hop} onClick={hop}>
          {BOUNCING.map((letter, i) => (
            <span key={i} className="inline-block origin-bottom">
              {letter}
            </span>
          ))}
        </span>{' '}
        <span data-loose="" className="inline-block origin-bottom">
          y
        </span>{' '}
        <span className="inline-block whitespace-nowrap" onPointerEnter={pull} onClick={pull}>
          <span ref={elastic} className="inline-block origin-left">
            se estiran.
          </span>
        </span>
      </span>
    </h1>
  )
}
