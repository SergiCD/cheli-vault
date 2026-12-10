import type { ComponentMeta } from '../types'

export const meta: ComponentMeta = {
  slug: 'heatwave',
  name: 'Heatwave',
  description:
    'Un fondo de arcos de calor que suben desde un punto y tiemblan como el aire sobre el asfalto. El cursor los calienta y un clic suelta una onda.',
  tags: ['fondo', 'canvas', 'calor', 'generativo', 'onda'],
  license: 'own',
  author: { name: 'SergiCD', url: 'https://github.com/SergiCD' },
  props: [
    { name: 'color', type: 'color', default: '#ff6a2b', description: 'El color del calor en su punto más vivo.' },
    {
      name: 'intensity',
      type: 'number',
      default: 60,
      min: 10,
      max: 100,
      description: 'Lo brillantes y gruesos que son los arcos.',
    },
    {
      name: 'speed',
      type: 'number',
      default: 1,
      min: 0.2,
      max: 3,
      step: 0.1,
      description: 'Lo rápido que suben los arcos.',
    },
    {
      name: 'arcs',
      type: 'number',
      default: 14,
      min: 4,
      max: 28,
      description: 'Cuántos arcos hay en el aire a la vez.',
    },
    {
      name: 'interactive',
      type: 'boolean',
      default: true,
      description: 'Se calienta bajo el cursor y suelta una onda al hacer clic.',
    },
  ],
}
