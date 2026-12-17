# Reviewing a component

## The state sheet

With the dev server running (preview "dev"), open
`http://localhost:5173/components/<slug>` in the built-in browser and zoom
on the component for each picture:

1. Rest, two seconds after load (it must be still).
2. Hover on the main control (`computer` → `hover`, wait 0.4 s).
3. Press: hold the pointer down (`left_click_drag` with the same start and
   end, or a press in the middle of a drag).
4. Mid change: a few frames into the transition (wait 0.15 s after a click).
5. Done, after it settles.
6. Keyboard: Tab to it and use its keys; the focus ring must show.
7. The same rest and done pictures in the other colour scheme
   (`resize_window` with `colorScheme`) and at 390 px.

Compare 1 and 2 side by side: if they look the same, the hover is missing.

## The review list

A component passes when none of these is true:

- [ ] Hover changes only a colour, or nothing.
- [ ] Press has no give (no squash, sink or darkening).
- [ ] A state change is a swap or a plain fade.
- [ ] Something still moves at rest without reporting anything.
- [ ] Something reports a live process (playing, recording, speaking) but
      does not move.
- [ ] The object is a flat rectangle with a drop shadow and no material detail.
- [ ] Highlights and shadows disagree about where the light is.
- [ ] Content is fake or generic ("Item 1", "Lorem", "Usuario").
- [ ] Wide, heavy pills, or more than one type size per role.
- [ ] Violet glow, gradient, scan line or noise that explains nothing.
- [ ] It is a near-clone of a reference piece in shape, content and motion.
- [ ] Touch needs hover to work.
- [ ] Reduced motion hides information or leaves something half-moved.
- [ ] A screen reader cannot tell what changed.
- [ ] Dark or light mode breaks contrast.

## Reviewing the whole vault

To review many components at once, make a table with one row per
component: verb, material, hover, press, change, meaning motion, and the
one improvement that would lift it most. Rank the improvements by how much
they change the feel against how much code they need, and propose the top
few as separate small pull requests.
