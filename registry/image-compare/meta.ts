import type { ComponentMeta } from '../types'

export const meta: ComponentMeta = {
  slug: 'image-compare',
  name: 'Image compare',
  description:
    'Antes y después de una misma imagen: arrastra la línea y los píxeles se convierten en cuadro; si la lanzas, se desliza hasta el borde.',
  tags: ['imagen', 'foto', 'antes y después'],
  license: 'MIT',
  author: { name: 'Lorenzo Cabra (Bencho)', url: 'https://bencho.dev' },
  props: [
    { name: 'labels', type: 'boolean', default: true, description: 'Muestra las etiquetas de cada lado.' },
    { name: 'corner', type: 'number', default: 20, min: 0, max: 28, description: 'Radio de las esquinas, en píxeles.' },
  ],
}
