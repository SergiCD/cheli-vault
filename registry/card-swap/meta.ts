import type { ComponentMeta } from '../types'

export const meta: ComponentMeta = {
  slug: 'card-swap',
  name: 'Card swap',
  description: 'Una pila de tarjetas con foto: pulsa o lanza la de delante y pasa al fondo mientras las demás avanzan.',
  tags: ['carrusel', 'tarjetas', 'fotos', 'galería'],
  license: 'MIT',
  author: { name: 'Lorenzo Cabra (Bencho)', url: 'https://bencho.dev' },
  props: [
    { name: 'auto', type: 'boolean', default: false, description: 'Cambia de tarjeta sola cada pocos segundos.' },
    {
      name: 'every',
      type: 'number',
      default: 4,
      min: 2,
      max: 8,
      description: 'Segundos entre cambios, con auto activado.',
    },
  ],
}
