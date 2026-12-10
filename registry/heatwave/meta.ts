import type { ComponentMeta } from '../types'

export const meta: ComponentMeta = {
  slug: 'heatwave',
  name: 'Heatwave',
  description:
    'Un fondo de bandas de calor que suben desde un punto, como el aire visto con una cámara térmica. El cursor las calienta y un clic suelta una onda.',
  tags: ['fondo', 'canvas', 'calor', 'térmico', 'onda'],
  license: 'own',
  author: { name: 'SergiCD', url: 'https://github.com/SergiCD' },
  props: [
    {
      name: 'palette',
      type: 'select',
      options: ['Aurora', 'Brasa', 'Océano'],
      default: 'Aurora',
      description: 'El mapa de color, de frío a caliente.',
    },
    {
      name: 'intensity',
      type: 'number',
      default: 70,
      min: 10,
      max: 100,
      description: 'Lo calientes que van las bandas.',
    },
    {
      name: 'speed',
      type: 'number',
      default: 1,
      min: 0.2,
      max: 3,
      step: 0.1,
      description: 'Lo rápido que suben las bandas.',
    },
    {
      name: 'arcs',
      type: 'number',
      default: 6,
      min: 3,
      max: 12,
      description: 'Cuántas bandas hay en el aire a la vez.',
    },
    {
      name: 'interactive',
      type: 'boolean',
      default: true,
      description: 'Se calienta bajo el cursor y suelta una onda al hacer clic.',
    },
  ],
}
