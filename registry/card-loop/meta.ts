import type { ComponentMeta } from '../types'

export const meta: ComponentMeta = {
  slug: 'card-loop',
  name: 'Card loop',
  description:
    'Un carrusel en profundidad: arrastra y la fila avanza con tu mano; la carta de delante se abre como una puerta y da la vuelta hasta el fondo.',
  tags: ['carrusel', 'tarjetas', 'fotos', 'galería', 'bucle'],
  license: 'own',
  author: { name: 'SergiCD', url: 'https://github.com/SergiCD' },
  props: [
    { name: 'auto', type: 'boolean', default: false, description: 'Pasa de carta sola cada pocos segundos.' },
    {
      name: 'every',
      type: 'number',
      default: 4,
      min: 2,
      max: 8,
      description: 'Segundos entre cartas, con auto activado.',
    },
    {
      name: 'bounce',
      type: 'number',
      default: 45,
      min: 0,
      max: 100,
      description: 'Cuánto se balancea al llegar una carta.',
    },
    { name: 'corner', type: 'number', default: 26, min: 0, max: 40, description: 'Radio de las esquinas, en píxeles.' },
  ],
}
