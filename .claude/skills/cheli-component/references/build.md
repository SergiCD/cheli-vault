# Building a component

## Folder

`registry/<slug>/`:

| File                | What it holds                                                                                      |
| ------------------- | -------------------------------------------------------------------------------------------------- |
| `meta.ts`           | `ComponentMeta` (see `registry/types.ts`): name, Spanish description, tags, licence, author, props |
| `preview.tsx`       | The component with realistic content; spreads the settings panel's props                           |
| `demo.ts`           | `DemoStep[]` that plays the verb and ends on the best state                                        |
| `<Name>.tsx`/`.css` | The component; classes prefixed with the slug's short name                                         |
| `<logic>.ts`        | Pure maths (springs, layout, hit tests), with `<logic>.test.ts`                                    |

- The logic file must not share the component's name in any case
  (`dock.ts` next to `Dock.tsx` breaks Vite on macOS). Name it after what it
  computes: `lens.ts`, `paper.ts`, `shape.ts`.
- Add the slug to `registry/groups.ts` in its section. Every open PR touches
  that file, so expect a conflict there when several merge.
- Props the settings panel can tune go in `meta.ts`; keep them few and
  meaningful (an intensity, a colour mode, a count). Colour mode is
  `color: 'Grises' | 'Color'` and uses `--cv-chart-1…5`.

## Motion

One spring helper and one loop that stops when nothing moves:

```ts
export interface Spring {
  at: number
  speed: number
}

export function pull(spring: Spring, goal: number, dt: number, stiff: number, drag: number) {
  spring.speed += ((goal - spring.at) * stiff - spring.speed * drag) * dt
  spring.at += spring.speed * dt
  if (Math.abs(goal - spring.at) > 0.0005 || Math.abs(spring.speed) > 0.005) return true
  spring.at = goal
  spring.speed = 0
  return false
}
```

```ts
function run() {
  const s = m.current
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    snapEverythingToItsGoal()
    paint()
    return
  }
  if (s.raf) return
  s.last = 0
  const tick = (now: number) => {
    const time = s.last ? Math.min(0.05, (now - s.last) / 1000) : 1 / 60
    s.last = now
    let moving = true
    for (let left = time; left > 0; left -= 1 / 240) moving = advance(1 / 240)
    paint()
    s.raf = moving ? requestAnimationFrame(tick) : 0
  }
  s.raf = requestAnimationFrame(tick)
}
```

- State that changes every frame lives in a ref and is painted straight to
  the DOM (`style.transform`, CSS variables); React state only for what the
  markup needs.
- Call `run()` from every input (pointer, key, prop change). It is cheap
  when already running.
- `setPointerCapture` inside `try/catch`; cancel the frame on unmount.
- Stiffness around 170–520 and drag 9–26 cover most needs: low drag for a
  pop that overshoots, high drag for a glide.
- CSS transitions are fine for hover tints and focus rings; anything with
  weight goes through the spring.

## Lint traps (`oxlint --deny-warnings`)

- An effect meant to run once:
  `// eslint-disable-next-line react-hooks/exhaustive-deps -- <reason>`.
- `setState` inside an effect:
  `// eslint-disable-next-line react-hooks/set-state-in-effect -- <reason>`.
- Never assign `ref.current` during render; do it in an effect or a handler.
- Never mutate a value reached through `a && b`; use an early return.
- A computed `-0` breaks `toEqual`; write `0 - x` when the result can be zero.

## Accessibility

- Native `<button>` and `<input>` where possible; otherwise a role, a
  roving `tabIndex` and key handlers (arrows, Enter, Escape).
- A visually hidden live region announces what changed in words.
- Hidden faces of a morphing control get `inert`.

## Before the pull request

```bash
npm run check
```

It runs the types, the lint, Prettier and the tests, exactly as CI does.
