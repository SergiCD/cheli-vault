import type { ComponentMeta } from '../types'

export const meta: ComponentMeta = {
  slug: 'pixel-compare',
  name: 'Pixel compare',
  description:
    'Píxeles a un lado y la foto al otro, sin línea en medio: arrastra y cada bloque se parte en otros más pequeños hasta convertirse en la imagen. Si vuelves, se juntan.',
  tags: ['imagen', 'foto', 'antes y después', 'píxeles', 'comparar'],
  license: 'own',
  author: { name: 'SergiCD', url: 'https://github.com/SergiCD' },
  props: [
    {
      name: 'block',
      type: 'number',
      default: 36,
      min: 24,
      max: 72,
      step: 12,
      description: 'Lado de los píxeles más grandes.',
    },
    {
      name: 'band',
      type: 'number',
      default: 90,
      min: 40,
      max: 200,
      description: 'Ancho de la franja donde se parten.',
    },
    { name: 'corner', type: 'number', default: 20, min: 0, max: 28, description: 'Radio de las esquinas, en píxeles.' },
    { name: 'labels', type: 'boolean', default: true, description: 'Muestra el nombre de cada lado.' },
  ],
}
