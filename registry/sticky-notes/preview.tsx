import type { ComponentProps } from 'react'
import { type Note, StickyNotes } from './StickyNotes'
import './StickyNotes.css'

const NOTES: readonly Note[] = [
  { text: 'Llamar a Marta antes de las 17:00' },
  { text: 'Idea: modo oscuro también en el móvil' },
  { text: 'Comprar pan, café y pilas AA' },
]

// The settings panel on the detail page passes the props it is tuning.
export default function Preview(props: Partial<ComponentProps<typeof StickyNotes>>) {
  return <StickyNotes notes={NOTES} {...props} />
}
