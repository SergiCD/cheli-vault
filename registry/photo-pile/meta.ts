import type { ComponentMeta } from '../types'

export const meta: ComponentMeta = {
  slug: 'photo-pile',
  name: 'Photo pile',
  description:
    'Un montón de fotos en papel: pulsa o lanza la de arriba y sale volando, da la vuelta y se cuela debajo de las demás.',
  tags: ['carrusel', 'tarjetas', 'fotos', 'galería', 'pila'],
  license: 'own',
  author: { name: 'SergiCD', url: 'https://github.com/SergiCD' },
  props: [
    { name: 'auto', type: 'boolean', default: false, description: 'Cambia de foto sola cada pocos segundos.' },
    {
      name: 'every',
      type: 'number',
      default: 4,
      min: 2,
      max: 8,
      description: 'Segundos entre cambios, con auto activado.',
    },
    {
      name: 'bounce',
      type: 'number',
      default: 50,
      min: 0,
      max: 100,
      description: 'Lo sueltas que están: cuánto se mueven al caer.',
    },
  ],
}
