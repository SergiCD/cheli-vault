import { useEffect, useRef } from 'react'
import { outline } from '@/lib/mark'

const ASLEEP = outline(0)

/** How far away, in pixels, something has to be for the eyes to turn all the way. */
const SIGHT = 140

/**
 * The logo. Inside a link or a button it wakes up while that is pointed at or
 * focused: its tips rise into ears, the eyes open, follow the pointer and blink.
 * With reduced motion it stays the logo.
 */
export function Mark({ size = 32, gaze }: { size?: number; gaze?: 'up' }) {
  const root = useRef<SVGSVGElement>(null)

  useEffect(() => {
    const svg = root.current
    const host = svg?.closest<HTMLElement>('a, button')
    const shape = svg?.querySelector('path')
    if (!svg || !host || !shape) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const awake = spring(80, 11.5)
    const press = spring(260, 12)
    const x = spring(140, 16)
    const y = spring(140, 16)
    const springs = [awake, press, x, y]
    let lids = 1
    let shutting = false
    let nextBlink = 0
    let frame = 0
    let last = 0

    const paint = () => {
      const there = Math.min(1, Math.max(0, awake.at))
      shape.setAttribute('d', outline(awake.at, { x: x.at, y: y.at, lids, trail: x.speed * there * 0.9 }))
      const lean = x.at * 4 * there - 4 * there
      const wide = 1 + press.at * 0.13
      const tall = 1 - press.at * 0.16
      // Squashed against its own feet, not around its middle.
      shape.setAttribute('transform', `translate(0 80) rotate(${lean}) scale(${wide} ${tall}) translate(0 -80)`)
    }

    const step = (now: number) => {
      const dt = Math.min((now - last) / 1000, 1 / 30)
      last = now
      for (const one of springs) {
        one.speed += ((one.goal - one.at) * one.stiffness - one.speed * one.drag) * dt
        one.at += one.speed * dt
      }
      if (now > nextBlink) {
        shutting = true
        nextBlink = now + 2200 + Math.random() * 2600
      }
      lids = shutting ? Math.max(0, lids - dt * 13) : Math.min(1, lids + dt * 9)
      if (lids === 0) shutting = false

      const asleep =
        awake.goal === 0 && springs.every((one) => Math.abs(one.goal - one.at) < 0.002 && Math.abs(one.speed) < 0.02)
      if (asleep) {
        shape.setAttribute('d', ASLEEP)
        shape.removeAttribute('transform')
        frame = 0
        return
      }
      paint()
      frame = requestAnimationFrame(step)
    }

    const look = (event: PointerEvent) => {
      const box = svg.getBoundingClientRect()
      x.goal = clamp((event.clientX - box.left - box.width / 2) / SIGHT)
      y.goal = clamp((event.clientY - box.top - box.height / 2) / SIGHT)
    }
    const wake = () => {
      awake.goal = 1
      if (gaze === 'up') y.goal = -1
      if (frame) return
      last = performance.now()
      nextBlink = last + 1600
      frame = requestAnimationFrame(step)
    }
    const sleep = () => {
      // Still pointed at or focused: stay up.
      if (host.matches(':hover, :focus-visible')) return
      for (const one of springs) one.goal = 0
    }
    const enter = (event: PointerEvent) => {
      if (event.pointerType === 'mouse') wake()
    }
    const focus = () => {
      if (host.matches(':focus-visible')) wake()
    }
    const down = () => {
      press.goal = 0.9
    }
    const up = () => {
      press.goal = 0
    }

    host.addEventListener('pointerenter', enter)
    host.addEventListener('pointerleave', sleep)
    if (!gaze) host.addEventListener('pointermove', look)
    host.addEventListener('pointerdown', down)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    host.addEventListener('focus', focus)
    host.addEventListener('blur', sleep)
    return () => {
      cancelAnimationFrame(frame)
      host.removeEventListener('pointerenter', enter)
      host.removeEventListener('pointerleave', sleep)
      host.removeEventListener('pointermove', look)
      host.removeEventListener('pointerdown', down)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
      host.removeEventListener('focus', focus)
      host.removeEventListener('blur', sleep)
    }
  }, [gaze])

  return (
    <svg
      ref={root}
      width={size}
      height={size}
      viewBox="-100 -100 200 200"
      className="overflow-visible"
      aria-hidden="true"
    >
      <path d={ASLEEP} fill="currentColor" fillRule="evenodd" />
    </svg>
  )
}

function spring(stiffness: number, drag: number) {
  return { at: 0, speed: 0, goal: 0, stiffness, drag }
}

function clamp(value: number) {
  return Math.min(1, Math.max(-1, value))
}
