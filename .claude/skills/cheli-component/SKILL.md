---
name: cheli-component
description: Build, rework or review a Cheli Vault component so it is alive to the touch and never looks generic. Use it for every new component in `registry/`, for any rework ("le falta algo", "se ve muy AI", "que haga algo al pasar el ratón"), for a batch of new modules, and when reviewing existing components against the art direction, even if the request only names the component and not this skill.
---

# Cheli Vault component

A component here is one physical idea, designed in every state. Most weak
components are weak for the same reasons: the hover does nothing, the
object has no material, and a state swaps instead of turning into the next.
This routine catches those before Sergi has to.

Read `STYLE.md` at the repo root first: it is the art direction, and this
skill only orders the work around it.

## 1. Write the card, then stop

Before touching code, write the card and show it to Sergi in Spanish, short:

```text
Nombre: Sticky notes
Verbo: cuelgan del dedo y se deslizan al lanzarlas
Uso: un tablero de recordatorios en un panel
Material: papel adhesivo (tira de pegamento, esquina que se levanta, sombra que crece al despegar)
Reposo: tres notas quietas, un poco giradas
Hover: la esquina libre se levanta 2–3°, la sombra se abre
Pulsar: la nota se despega del tablero (sombra más larga, escala 1.03)
Arrastrar: cuelga del punto agarrado y gira con la velocidad
Cambio: al soltar se desliza y rebota en el borde, se asienta con un muelle
Final / deshacer / vacío: …
Teclado: flechas mueven la nota, Enter la sube arriba
Movimiento que informa: ninguno; en reposo, todo quieto
Detalle propio: lo que hace que no sea una copia (ver paso 2)
```

Every line of the state table in `STYLE.md` gets an answer. "Nada" is not
an answer for hover or press: if the object has no natural anticipation,
find the part of it the action is about and make that part lean in.

Wait for Sergi's yes on the card when the component is new. For a small
rework, show the card and go on.

## 2. Check it is ours

- Look for the closest piece in the reference libraries Sergi follows (they
  are listed in Claude's project memory, not in this repo; never name them
  in code, docs, commits or pull requests). Learn from how it treats states
  and hover; then make sure ours differs in at least two of shape, content
  and motion. Write in the card what ours does that theirs does not.
- Check the vault itself (`registry/`) so two components do not share a verb.

## 3. Build

Follow `references/build.md`: the folder layout, the spring loop, the lint
traps that have already cost time, and where to register the component.
Build the states in the card's order, and the material details last but
not least: they are what makes it read as made by hand.

## 4. Look at every state

Run `npm run check`, then open the component in the built-in browser
(preview "dev", `http://localhost:5173/components/<slug>`) and capture the
state sheet described in `references/review.md`: rest, hover, press, mid
drag or change, done, in dark and in light, plus 390 px. Read each picture
against the review list in that file. Fix and capture again until nothing
on the list is left.

## 5. Ship

- One component per branch (`feat/<slug>` or `fix/<slug>-<what>`), one small
  pull request (about 400 lines), title and body in Spanish, code and
  commits in English, no AI attribution anywhere.
- Fill the PR template, including what was not tested (a real phone, for
  example).
- Merge only when Sergi says so.
