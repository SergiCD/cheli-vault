import type { ComponentMeta } from '../types'

export const meta: ComponentMeta = {
  slug: 'join-call',
  name: 'Join call',
  description:
    'Únete a una llamada: sales del botón y los demás te hacen sitio en la fila. Quien habla se hincha con su voz, y puedes cogerlos y soltarlos.',
  tags: ['llamada', 'reunión', 'videollamada', 'avatares', 'voz', 'burbujas', 'equipo'],
  license: 'own',
  author: { name: 'SergiCD', url: 'https://github.com/SergiCD' },
  props: [
    { name: 'title', type: 'string', default: 'Revisión de diseño', description: 'De qué va la llamada.' },
    {
      name: 'swell',
      type: 'number',
      default: 50,
      min: 0,
      max: 100,
      description: 'Cuánto se hincha quien habla.',
    },
  ],
}
