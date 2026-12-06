import type { ComponentMeta } from '../types'

export const meta: ComponentMeta = {
  slug: 'card-swap',
  name: 'Card swap',
  description: 'Una pila de tarjetas con foto: pulsa o lanza la de delante y pasa al fondo mientras las demás avanzan.',
  tags: ['carrusel', 'tarjetas', 'fotos', 'galería'],
  license: 'MIT',
  author: { name: 'Lorenzo Cabra (Bencho)', url: 'https://bencho.dev' },
  props: [
    { name: 'auto', type: 'boolean', default: false, description: 'Swap by itself every few seconds.' },
    { name: 'every', type: 'number', default: 4, min: 2, max: 8, description: 'Seconds between swaps, with auto on.' },
  ],
}
