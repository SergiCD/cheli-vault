import type { ComponentMeta } from '../types'

export const meta: ComponentMeta = {
  slug: 'dock',
  name: 'Dock',
  description:
    'Los iconos crecen bajo el cursor como bajo una lupa y ensanchan la barra. Al abrir una app, salta y rebota sobre la barra.',
  tags: ['dock', 'lupa', 'iconos', 'apps', 'barra', 'escritorio', 'menú'],
  license: 'own',
  author: { name: 'SergiCD', url: 'https://github.com/SergiCD' },
  props: [
    {
      name: 'magnify',
      type: 'number',
      default: 60,
      min: 0,
      max: 100,
      description: 'Cuánto crecen los iconos bajo el cursor.',
    },
    { name: 'labels', type: 'boolean', default: true, description: 'Muestra el nombre de la app bajo el cursor.' },
    {
      name: 'color',
      type: 'select',
      options: ['Grises', 'Color'],
      default: 'Color',
      description: 'Los iconos en los colores de los gráficos o en grises.',
    },
  ],
}
