import type { ComponentMeta } from '../types'

export const meta: ComponentMeta = {
  slug: 'generate-reveal',
  name: 'Generate reveal',
  description:
    'Pulsa Revelar y la foto aparece como en un cuarto oscuro: un mosaico que se afina y grano que se va, con el porcentaje en el centro.',
  tags: ['cargando', 'generar', 'imagen', 'IA', 'revelado', 'loader'],
  license: 'own',
  author: { name: 'SergiCD', url: 'https://github.com/SergiCD' },
  props: [
    {
      name: 'pace',
      type: 'number',
      default: 5,
      min: 2,
      max: 10,
      description: 'Segundos desde que pulsas hasta la foto terminada.',
    },
    {
      name: 'grain',
      type: 'boolean',
      default: true,
      description: 'Grano de película sobre la foto mientras se revela.',
    },
  ],
}
