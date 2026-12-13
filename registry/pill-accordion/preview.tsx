import type { ComponentProps } from 'react'
import { PillAccordion } from './PillAccordion'
import './PillAccordion.css'

// A fixed frame, so the tile around it stays still while the pile grows and shrinks.
// The settings panel on the detail page passes the props it is tuning.
export default function Preview(props: ComponentProps<typeof PillAccordion>) {
  return (
    <div style={{ display: 'grid', alignItems: 'center', height: 340 }}>
      <PillAccordion {...props} />
    </div>
  )
}
