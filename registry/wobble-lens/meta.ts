import type { ComponentMeta } from '../types'

export const meta: ComponentMeta = {
  slug: 'wobble-lens',
  name: 'Wobble lens',
  description:
    'Una lupa de cristal que sigue al cursor con un muelle: se estira al moverse y rebota un poco al llegar.',
  tags: ['lupa', 'zoom', 'muelle', 'imagen', 'cristal'],
  license: 'own',
  author: { name: 'SergiCD', url: 'https://github.com/SergiCD' },
  props: [
    { name: 'zoom', type: 'number', default: 1.6, min: 1.2, max: 3, step: 0.1, description: 'Cuánto aumenta la lupa.' },
    {
      name: 'size',
      type: 'number',
      default: 140,
      min: 90,
      max: 200,
      description: 'El diámetro de la lupa, en píxeles.',
    },
    {
      name: 'wobble',
      type: 'number',
      default: 60,
      min: 0,
      max: 100,
      description: 'Cuánto se estira y rebota al moverla.',
    },
  ],
}
