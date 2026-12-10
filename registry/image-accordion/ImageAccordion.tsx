import { useState } from 'react'

/*
 * Image accordion: a row of tall slices of different pictures. The one under
 * the pointer (or with focus) opens wide and the rest narrow to make room,
 * with a little overshoot so it feels pulled rather than slid.
 */

const PANELS = [
  { src: '/img/torii-fuji.jpg', title: 'Torii y Fuji' },
  { src: '/img/ginkgo-shrine.jpg', title: 'Ginkgo' },
  { src: '/img/double-arch.jpg', title: 'Doble arco' },
  { src: '/img/garden-pagoda.jpg', title: 'Pagoda' },
  { src: '/img/moss-guardian.jpg', title: 'Guardián' },
]

interface ImageAccordionProps {
  /** How many times wider the open slice is than a closed one. */
  expand?: number
  /** Corner radius of each slice, in pixels. */
  corner?: number
  /** Show the title on the open slice. */
  labels?: boolean
}

export function ImageAccordion({ expand = 4, corner = 16, labels = true }: ImageAccordionProps) {
  const [open, setOpen] = useState(2)

  return (
    <ul className="acc" onPointerLeave={() => setOpen(2)}>
      {PANELS.map((panel, index) => (
        <li
          key={panel.src}
          className="acc-panel"
          data-open={index === open || undefined}
          style={{ flexGrow: index === open ? expand : 1, borderRadius: corner }}
          tabIndex={0}
          aria-label={panel.title}
          aria-expanded={index === open}
          onPointerEnter={() => setOpen(index)}
          onFocus={() => setOpen(index)}
        >
          <img src={panel.src} alt="" draggable={false} />
          {labels && <span className="acc-title">{panel.title}</span>}
        </li>
      ))}
    </ul>
  )
}
