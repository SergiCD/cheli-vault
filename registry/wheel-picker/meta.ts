import type { ComponentMeta } from '../types'

export const meta: ComponentMeta = {
  slug: 'wheel-picker',
  name: 'Wheel picker',
  description:
    'Una rueda selectora en 3D: lánzala y sigue girando con tu velocidad, frena y encaja en el valor más cercano.',
  tags: ['selector', 'rueda', 'hora', 'picker', 'input', 'inercia'],
  license: 'own',
  author: { name: 'SergiCD', url: 'https://github.com/SergiCD' },
  props: [
    { name: 'loop', type: 'boolean', default: true, description: 'Al pasar del último vuelve al primero.' },
    {
      name: 'rows',
      type: 'number',
      default: 5,
      min: 3,
      max: 9,
      step: 2,
      description: 'Cuántas filas se ven, con la elegida en el centro.',
    },
    {
      name: 'curve',
      type: 'number',
      default: 22,
      min: 12,
      max: 30,
      description: 'Grados entre filas: más es un tambor más curvo.',
    },
  ],
}
