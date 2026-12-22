import { useEffect, useRef } from 'react'
import type { CSSProperties } from 'react'

/** How far the light reaches, in pixels. */
const REACH = 240

/**
 * A blueprint behind the hero: a grid with a heavier line every five squares,
 * laid diagonally on a floor that runs away from you. Under the mouse a lamp lights the
 * grid in the accent colour and trails the pointer on a spring, so it lags a
 * little and settles. On touch, or with reduced motion, the plan stays still.
 */
export function Blueprint() {
  const root = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const plan = root.current
    const area = plan?.parentElement
    if (!plan || !area) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const lamp = { x: 0, y: 0, vx: 0, vy: 0, goalX: 0, goalY: 0 }
    let frame = 0
    let last = 0

    const paint = () => {
      plan.style.setProperty('--lamp-x', `${lamp.x}px`)
      plan.style.setProperty('--lamp-y', `${lamp.y}px`)
    }

    const step = (now: number) => {
      const dt = Math.min((now - last) / 1000, 1 / 30)
      last = now
      // A soft spring: it trails the pointer and comes to rest without bouncing much.
      for (const [at, speed, goal] of [
        ['x', 'vx', 'goalX'],
        ['y', 'vy', 'goalY'],
      ] as const) {
        lamp[speed] += ((lamp[goal] - lamp[at]) * 90 - lamp[speed] * 16) * dt
        lamp[at] += lamp[speed] * dt
      }
      paint()
      const resting =
        Math.abs(lamp.goalX - lamp.x) + Math.abs(lamp.goalY - lamp.y) < 0.5 && Math.abs(lamp.vx) + Math.abs(lamp.vy) < 1
      frame = resting ? 0 : requestAnimationFrame(step)
    }

    const move = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return
      const box = area.getBoundingClientRect()
      lamp.goalX = event.clientX - box.left
      lamp.goalY = event.clientY - box.top
      if (!plan.dataset.lit) {
        // Light up where the pointer is, instead of flying in from a corner.
        Object.assign(lamp, { x: lamp.goalX, y: lamp.goalY, vx: 0, vy: 0 })
        paint()
        plan.dataset.lit = ''
      }
      if (!frame) {
        last = performance.now()
        frame = requestAnimationFrame(step)
      }
    }
    const leave = () => delete plan.dataset.lit

    area.addEventListener('pointermove', move)
    area.addEventListener('pointerleave', leave)
    return () => {
      cancelAnimationFrame(frame)
      area.removeEventListener('pointermove', move)
      area.removeEventListener('pointerleave', leave)
    }
  }, [])

  return (
    <div ref={root} aria-hidden="true" className="blueprint" style={{ '--lamp-reach': `${REACH}px` } as CSSProperties}>
      <div className="blueprint-plan" />
      <div className="blueprint-plan blueprint-lamp" />
    </div>
  )
}
