import type { ComponentMeta } from '../types'

export const meta: ComponentMeta = {
  slug: 'year-heatmap',
  name: 'Year heat map',
  description:
    'Un año de un hábito en doce meses pequeños. El día que tocas crece con sus vecinos, el resto de meses se apaga y arriba lees ese día y su mes.',
  tags: ['calendario', 'heat map', 'año', 'actividad', 'hábito', 'racha', 'datos', 'gráfico'],
  license: 'own',
  author: { name: 'SergiCD', url: 'https://github.com/SergiCD' },
  props: [
    { name: 'title', type: 'string', default: 'Lectura', description: 'Qué se cuenta.' },
    { name: 'unit', type: 'string', default: 'páginas', description: 'La unidad, en plural.' },
    {
      name: 'swell',
      type: 'number',
      default: 60,
      min: 0,
      max: 100,
      description: 'Cuánto crece el día que tocas.',
    },
    {
      name: 'color',
      type: 'select',
      options: ['Grises', 'Color'],
      default: 'Color',
      description: 'Los días en tonos de lima o en grises.',
    },
  ],
}
