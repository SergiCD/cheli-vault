import type { ComponentProps } from 'react'
import { Bell, Check, ImageUp, Send } from 'lucide-react'
import { type Toast, ToastStack } from './ToastStack'
import './ToastStack.css'

const TOASTS: readonly Toast[] = [
  { icon: ImageUp, title: 'Foto subida', text: 'portada.jpg · 2,4 MB' },
  { icon: Check, title: 'Cambios guardados', text: 'Proyecto «Portada»', action: 'Deshacer', good: true },
  { icon: Send, title: 'Mensaje enviado', text: 'A Marta, hace un momento', action: 'Ver' },
  { icon: Bell, title: 'Reunión en 10 minutos', text: 'Revisión de diseño · Sala 2' },
]

// The settings panel on the detail page passes the props it is tuning.
export default function Preview(props: Partial<ComponentProps<typeof ToastStack>>) {
  return <ToastStack toasts={TOASTS} {...props} />
}
