# Component style

How Cheli Vault components should look, move and behave. Read this before
building a new component or reworking one. The project skill
[`cheli-component`](.claude/skills/cheli-component/SKILL.md) turns it into a
step-by-step routine.

Every component is one physical idea, thought through in every state.

## 1. One verb, one use, one material

Before any code, a component is three words:

- **The verb:** the one physical thing it does. "Fills like a glass", "hangs
  from the finger", "tears off along the perforation". If it needs two verbs,
  it is two components or one too many.
- **The use:** where it fits in a real interface. "A like button on a post",
  "a reminder board in a dashboard". No use, no component.
- **The material:** what it is made of, kept to the end. Paper, card, glass,
  metal, rubber, jelly, liquid, ink. The material decides how it bends, how
  light falls on it and how it settles.

The description in `meta.ts` says the verb and the use in one or two plain
sentences: what you do, what it does back.

## 2. Every state, designed

A component is not its resting picture. Each one answers all of these,
and the answer is never "nothing happens":

| State          | Question it answers                                                        |
| -------------- | -------------------------------------------------------------------------- |
| Rest           | Is it calm, fully still, and does it already hint at what it does?         |
| Hover          | Does it **anticipate** the action? The object leans into what will happen. |
| Press          | Does it give under the finger (squash, sink, darken) before releasing?     |
| Drag or hold   | Does it follow the hand with weight, and show progress or tension?         |
| Change         | Does the old state **turn into** the new one, never swap or cross-fade?    |
| Done           | Is the end a small reward (a tick drawn, a settle, a count that rolls)?    |
| Undo or error  | Can it go back, and does an error read physically (a shake, a refusal)?    |
| Empty          | What does it look like with nothing in it?                                 |
| Keyboard       | Does focus show, and do arrows, Enter and Escape do the obvious thing?     |
| Reduced motion | Does it jump to each final state and keep every piece of information?      |

### Hover anticipates

Hover is a preview of the action, on the object the action is about:

- Join a call: the phone tilts and rings a little before you press.
- Delete: the bin lid lifts.
- Send: the plane leans forward.
- Upload: the arrow rises out of its tray.
- A sticky note: its free corner lifts off the board.

A colour change on its own is not an answer. Touch has no hover, so nothing
may depend on it: the press state carries the same hint.

### States morph

A change of state is staged. The join button splits into the call controls;
a pill closes into a circle and draws a tick; a count rolls only the digits
that change. Springs, staggered layers, and blur and scale moving together.

## 3. Motion with meaning

- **Springs, never easing curves.** Overshoot a little and settle. Exaggerate
  only when the effect is the point (the elastic slider).
- **Rest when idle.** Nothing loops on its own. The one exception is motion
  that carries information: a waveform while a song plays, level bars on the
  person speaking, a pulse while something is live. It stops when the thing
  it reports stops.
- **The hand leads.** What is grabbed stays under the finger; throws keep
  their speed; edges push back like rubber.

## 4. Material, committed

Flat coloured rectangles with a drop shadow are the main tell of a generic,
AI-made look. Once you name the material, give it the two or three details
that make it believable, and stop there:

- **Paper:** an adhesive strip or a pin, a corner that curls, a faint fibre
  or a ruled line, a crisp shadow that grows as it lifts, slight translucency.
- **Card:** a thickness edge, a sheen that follows the light, a perforation.
- **Glass:** blur behind it, a bright top edge, no heavy shadow.
- **Metal:** a hard specular line, weight in the motion, a click at the end.
- **Rubber or jelly:** stretch and squash along the speed, slow settle.
- **Liquid or ink:** slosh with inertia, thins with speed.

Light comes from one direction (above, slightly left) on every piece, in
light and dark.

## 5. Look

- **One object, centred on a quiet tile.** No decoration around it.
- **Colour with intent.** Interface colour comes from the cold greys in
  `registry/tokens.css` (`--cv-text`, `--cv-tile`, `--cv-edge`…), with the
  light value as a fallback: `var(--cv-text, #14181d)`. Colour comes from the
  content (photos), the effect itself (heat bands, a green tick) or the chart
  palette `--cv-chart-1…5`, where every hue has the same weight. Components
  that take colour offer `color: 'Grises' | 'Color'`.
- **Refined, not wide.** Thin pills, large radii, Inter, tabular numbers,
  labels inside the control. Simple still has to be polished.
- **Real content.** Real pictures from `public/img`, realistic names, times
  and amounts in Spanish; never "Lorem ipsum" or "Item 1".
- **No gimmicks.** No violet glow, scan lines, noise or gradients that explain
  nothing. Values are shown large and light.

## 6. Behaviour

- Works with mouse, touch and keyboard.
- Respects `prefers-reduced-motion` and pauses loops off screen.
- What the eye sees, a screen reader hears (live status text, ARIA states).
- Every component ships a `demo.ts` that shows its verb and its best state.

## 7. References and credit

Study how a reference thinks its states, its hover and its material; then
build our own object. A near-clone of someone else's piece, in shape, content
and motion together, gets redone. Reused code is credited as "Based on X" (see
[CONTRIBUTING.md](CONTRIBUTING.md#components-from-other-authors)).
