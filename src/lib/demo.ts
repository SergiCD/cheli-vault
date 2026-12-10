import type { DemoPoint, DemoStep } from '@registry/types'

/** Where the simulated cursor is, in viewport pixels, and whether it presses. */
export interface CursorState {
  x: number
  y: number
  pressed: boolean
}

const GLIDE_MS = 600
const POINTER_ID = 99

/**
 * Acts out a demo on a component: glides a cursor and sends it the pointer
 * events a real mouse would. The blocks accept scripted pointers (they skip
 * pointer capture for them), so the events go to the element pressed, the
 * way capture would send them. Stops cleanly, releasing any press, when the
 * signal aborts.
 */
export async function playDemo(
  root: HTMLElement,
  steps: readonly DemoStep[],
  onCursor: (cursor: CursorState | null) => void,
  signal: AbortSignal,
): Promise<void> {
  const box = root.getBoundingClientRect()
  let at = { x: box.left + box.width * 0.75, y: box.bottom + 24 }
  let pressed: Element | null = null
  // The element under the cursor, so entering and leaving can be announced.
  let hovered: Element | null = null

  const show = () => onCursor({ ...at, pressed: pressed !== null })
  const send = (type: string, target: Element | null, relatedTarget: Element | null = null) => {
    target?.dispatchEvent(
      new PointerEvent(type, {
        relatedTarget,
        bubbles: true,
        cancelable: true,
        composed: true,
        clientX: at.x,
        clientY: at.y,
        pointerId: POINTER_ID,
        pointerType: 'mouse',
        isPrimary: true,
        button: 0,
        buttons: pressed ? 1 : 0,
      }),
    )
  }
  const press = () => {
    pressed = document.elementFromPoint(at.x, at.y)
    send('pointerdown', pressed)
    show()
  }
  const release = (click: boolean) => {
    const target = pressed
    pressed = null
    send('pointerup', target)
    if (click && target)
      target.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, clientX: at.x, clientY: at.y }))
    show()
  }
  // pointerout/pointerover are what React builds onPointerEnter/onPointerLeave from.
  const hover = (next: Element | null) => {
    if (next === hovered) return
    send('pointerout', hovered, next)
    send('pointerover', next, hovered)
    hovered = next
  }
  const glide = async (to: { x: number; y: number }, ms: number) => {
    const from = at
    const start = performance.now()
    for (;;) {
      await nextFrame(signal)
      const t = Math.min(1, (performance.now() - start) / ms)
      const eased = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2
      at = { x: from.x + (to.x - from.x) * eased, y: from.y + (to.y - from.y) * eased }
      show()
      hover(document.elementFromPoint(at.x, at.y))
      send('pointermove', pressed ?? hovered)
      if (t === 1) return
    }
  }

  try {
    show()
    for (const step of steps) {
      if (step.do === 'move') await glide(locate(root, step.to), step.ms ?? GLIDE_MS)
      if (step.do === 'wait') await sleep(step.ms, signal)
      if (step.do === 'click') {
        if (step.at) await glide(locate(root, step.at), GLIDE_MS)
        press()
        await sleep(120, signal)
        release(true)
        await sleep(200, signal)
      }
      if (step.do === 'drag') {
        press()
        const leg = (step.ms ?? GLIDE_MS * step.path.length) / step.path.length
        for (const point of step.path) await glide(locate(root, point), leg)
        release(false)
      }
      if (step.do === 'type') {
        for (const char of step.text) {
          typeInto(document.activeElement, char)
          await sleep(step.ms ?? 180, signal)
        }
      }
    }
    await sleep(500, signal)
  } catch (error) {
    if (!(error instanceof DOMException && error.name === 'AbortError')) throw error
  } finally {
    if (pressed) release(false)
    hover(null)
    onCursor(null)
  }
}

/** Add one character to a focused input the way typing would, so React sees it. */
function typeInto(element: Element | null, char: string) {
  if (!(element instanceof HTMLInputElement)) return
  const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set
  setValue?.call(element, element.value + char)
  element.dispatchEvent(new Event('input', { bubbles: true }))
}

/** A demo point in viewport pixels, measured now (the page may have moved). */
function locate(root: HTMLElement, point: DemoPoint): { x: number; y: number } {
  const element = 'target' in point ? root.querySelector(point.target) : null
  const box = (element ?? root).getBoundingClientRect()
  const fx = 'target' in point ? 0.5 : point.x
  const fy = 'target' in point ? 0.5 : point.y
  return { x: box.left + box.width * fx, y: box.top + box.height * fy }
}

function nextFrame(signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) return reject(signal.reason)
    requestAnimationFrame(() => (signal.aborted ? reject(signal.reason) : resolve()))
  })
}

function sleep(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) return reject(signal.reason)
    const timer = window.setTimeout(resolve, ms)
    signal.addEventListener(
      'abort',
      () => {
        window.clearTimeout(timer)
        reject(signal.reason)
      },
      { once: true },
    )
  })
}
