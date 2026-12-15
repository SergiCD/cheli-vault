import type { ComponentProps } from 'react'
import { CardLoop, type LoopCard } from './CardLoop'
import './CardLoop.css'

const CARDS: readonly LoopCard[] = [
  { title: 'Hierba', src: '/img/image-accordion-1.jpg' },
  { title: 'Cumbre', src: '/img/image-accordion-4.jpg' },
  { title: 'Desierto', src: '/img/cursor-badge.jpg' },
  { title: 'Hojas', src: '/img/image-accordion-3.jpg' },
  { title: 'Pradera', src: '/img/wobble-lens.jpg' },
  { title: 'Turquesa', src: '/img/image-accordion-2.jpg' },
]

// The settings panel on the detail page passes the props it is tuning.
export default function Preview(props: ComponentProps<typeof CardLoop>) {
  return <CardLoop cards={CARDS} {...props} />
}
