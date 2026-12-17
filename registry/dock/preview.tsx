import type { ComponentProps } from 'react'
import { CalendarDays, Folder, ImageIcon, MessageCircle, Music2, Settings, Trash2 } from 'lucide-react'
import { type DockApp, Dock } from './Dock'
import './Dock.css'

const APPS: readonly DockApp[] = [
  { name: 'Archivos', icon: Folder, open: true },
  { name: 'Mensajes', icon: MessageCircle, open: true },
  { name: 'Música', icon: Music2 },
  { name: 'Fotos', icon: ImageIcon },
  { name: 'Calendario', icon: CalendarDays },
  { name: 'Ajustes', icon: Settings },
  { name: 'Papelera', icon: Trash2 },
]

// The settings panel on the detail page passes the props it is tuning.
export default function Preview(props: Partial<ComponentProps<typeof Dock>>) {
  return <Dock apps={APPS} {...props} />
}
