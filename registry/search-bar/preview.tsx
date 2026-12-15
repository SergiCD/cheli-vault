import type { ComponentProps } from 'react'
import { SearchBar } from './SearchBar'
import type { SearchItem } from './search'
import './SearchBar.css'

const ITEMS: readonly SearchItem[] = [
  { label: 'Facturas 2026', kind: 'Carpeta' },
  { label: 'Fotos de Lisboa', kind: 'Álbum' },
  { label: 'Nora Vega', kind: 'Contacto' },
  { label: 'Lista de la compra', kind: 'Nota' },
  { label: 'Lisboa en tres días', kind: 'Guía' },
  { label: 'Notas de la reunión', kind: 'Nota' },
  { label: 'Contrato del estudio', kind: 'PDF' },
  { label: 'Cumpleaños de Marc', kind: 'Evento' },
]

// The settings panel on the detail page passes the props it is tuning.
export default function Preview(props: Partial<ComponentProps<typeof SearchBar>>) {
  return <SearchBar items={ITEMS} {...props} />
}
