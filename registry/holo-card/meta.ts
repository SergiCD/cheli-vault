import type { ComponentMeta } from '../types'

export const meta: ComponentMeta = {
  slug: 'holo-card',
  name: 'Holo card',
  description:
    'Una carta coleccionable bajo una película holográfica: los colores cambian con el ángulo y los destellos brillan donde cae la luz.',
  tags: ['carta', 'holográfico', 'destellos', 'tilt', '3d'],
  license: 'own',
  author: { name: 'SergiCD', url: 'https://github.com/SergiCD' },
  props: [
    {
      name: 'intensity',
      type: 'number',
      default: 70,
      min: 0,
      max: 100,
      description: 'La fuerza de la película holográfica.',
    },
    {
      name: 'tilt',
      type: 'number',
      default: 14,
      min: 0,
      max: 25,
      description: 'Cuánto se inclina hacia el cursor, en grados.',
    },
    { name: 'glare', type: 'boolean', default: true, description: 'Un reflejo de luz que sigue al cursor.' },
    { name: 'glitter', type: 'boolean', default: true, description: 'Destellos en la película donde cae la luz.' },
  ],
}
