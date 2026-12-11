import type { ComponentMeta } from '../types'

export const meta: ComponentMeta = {
  slug: 'stickers',
  name: 'Stickers',
  description: 'Pegatinas troqueladas: se despegan al cogerlas, se inclinan al arrastrarlas y vuelan si las lanzas.',
  tags: ['pegatinas', 'arrastrar', 'inercia', 'drag', 'papel'],
  license: 'own',
  madeFor: "Unta'l",
  author: { name: 'SergiCD', url: 'https://github.com/SergiCD' },
  props: [
    {
      name: 'inertia',
      type: 'boolean',
      default: true,
      description: 'Si la sueltas en movimiento, sigue volando antes de pegarse.',
    },
    {
      name: 'tilt',
      type: 'number',
      default: 18,
      min: 0,
      max: 40,
      description: 'Cuánto se inclina hacia donde la arrastras, en grados.',
    },
    {
      name: 'peel',
      type: 'boolean',
      default: true,
      description: 'Al pasar el cursor, la pegatina se levanta por una esquina, como a punto de despegarse.',
    },
  ],
}
