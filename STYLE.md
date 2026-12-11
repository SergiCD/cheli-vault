# Component style

How Cheli Vault components should look, move and behave. Read this before
building a new component or reworking one.

## Look

- **One object, at rest.** Each component is a single piece centred on a quiet
  tile. No decoration around it; if something adds nothing, it goes.
- **Colour with intent.** The interface uses the neutral tokens in
  `registry/tokens.css` (ink, surfaces, edges), so it follows light and dark.
  Colour comes only from the content (photos) or from the effect itself (heat
  bands, holo film, a green tick).
- **Fat, round shapes, Bencho-style.** Pills, large radii, Inter, tabular
  numbers. Labels sit inside the control rather than next to it.
- **Real pictures**, from `public/img`, never generic placeholders.

## Motion

- **Physical and satisfying.** Springs that overshoot a little and settle,
  rubber bands that stretch and squash, digits that pop in, a shake on error.
- **Exaggerate only when the effect is the point** (the elastic slider); keep
  it subtle everywhere else (the image accordion glides, no bounce).
- **States transform, they do not swap.** Boxes fold into a "Verificado" pill,
  stories cross-fade, slices give way to each other.
- **No gimmicks.** Scan lines, glows and noise that do not explain anything are
  left out. Progress and values are shown large and light (a centred
  percentage that fades as the picture sharpens).

## Behaviour

- Works with mouse, touch and keyboard. Touch never depends on hover.
- Respects `prefers-reduced-motion`, and pauses canvas loops off screen.
- What the eye sees, a screen reader hears (live status text, ARIA states).
- Every component ships a `demo.ts` so the play button can show it working.

## References and credit

When a component follows a reference (Bencho, React Bits, a screenshot), match
what makes it good, but write our own code. Credit reused code as "Based on X"
(see [CONTRIBUTING.md](CONTRIBUTING.md#components-from-other-authors)).
