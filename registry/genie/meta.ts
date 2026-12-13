import type { ComponentMeta } from '../types'

export const meta: ComponentMeta = {
  slug: 'genie',
  name: 'Genie',
  description:
    'Una bandeja de fotos que se abren y se guardan como un genio en su lámpara: salen por un embudo líquido, aterrizan temblando y, al volver, su hueco da un trago. También puedes verterlas con el dedo.',
  tags: ['genio', 'foto', 'ventana', 'minimizar', 'bandeja', 'galería', 'embudo'],
  license: 'own',
  author: { name: 'SergiCD', url: 'https://github.com/SergiCD' },
  props: [
    {
      name: 'open',
      type: 'number',
      default: 1,
      min: 0,
      max: 4,
      description: 'La foto que empieza abierta; 0, ninguna.',
    },
    {
      name: 'speed',
      type: 'number',
      default: 1,
      min: 0.3,
      max: 2,
      step: 0.1,
      description: 'Lo rápido que se vierte.',
    },
    {
      name: 'bounce',
      type: 'number',
      default: 55,
      min: 0,
      max: 100,
      description: 'Lo que tiembla la foto al aterrizar.',
    },
  ],
}
