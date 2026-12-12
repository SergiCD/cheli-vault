import type { ComponentMeta } from '../types'

export const meta: ComponentMeta = {
  slug: 'generate-reveal',
  name: 'Generate reveal',
  description:
    'Pulsa Revelar y la foto se genera como con una IA: sale de un ruido de color muy desenfocado que se limpia paso a paso, con el porcentaje en el centro.',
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
      name: 'noise',
      type: 'boolean',
      default: true,
      description: 'Ruido de color que hierve sobre la foto mientras se genera.',
    },
  ],
}
