import type { ComponentMeta } from '../types'

export const meta: ComponentMeta = {
  slug: 'pill-accordion',
  name: 'Pill accordion',
  description:
    'Una pila de píldoras blandas: la que abres se hincha hasta ser una tarjeta y empuja a las demás, que se aplastan y rebotan en cadena.',
  tags: ['acordeón', 'píldora', 'preguntas', 'faq', 'desplegar', 'interfaz'],
  license: 'own',
  author: { name: 'SergiCD', url: 'https://github.com/SergiCD' },
  props: [
    { name: 'open', type: 'number', default: 1, min: 0, max: 4, description: 'La que empieza abierta; 0, ninguna.' },
    { name: 'single', type: 'boolean', default: true, description: 'Solo una abierta a la vez.' },
    { name: 'bounce', type: 'number', default: 55, min: 0, max: 100, description: 'Lo que rebota la pila.' },
  ],
}
