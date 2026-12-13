import type { ComponentMeta } from '../types'

export const meta: ComponentMeta = {
  slug: 'elastic-compare',
  name: 'Elastic compare',
  description:
    'Antes y después separados por una goma: se curva desde donde la coges, vibra al soltarla y, si la lanzas, corre hasta el borde.',
  tags: ['imagen', 'foto', 'comparar', 'antes y después', 'goma'],
  license: 'own',
  author: { name: 'SergiCD', url: 'https://github.com/SergiCD' },
  props: [
    { name: 'labels', type: 'boolean', default: true, description: 'Muestra el nombre de cada lado.' },
    {
      name: 'bounce',
      type: 'number',
      default: 50,
      min: 0,
      max: 100,
      description: 'Cuánto vibra la goma al soltarla.',
    },
    { name: 'corner', type: 'number', default: 28, min: 0, max: 40, description: 'Radio de las esquinas, en píxeles.' },
  ],
}
