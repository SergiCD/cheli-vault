import type { ComponentMeta } from '../types'

export const meta: ComponentMeta = {
  slug: 'image-accordion',
  name: 'Image accordion',
  description:
    'Una fila de franjas con fotos: la que señalas se abre a lo ancho y las demás le dejan sitio. En móvil, un toque la deja abierta.',
  tags: ['acordeón', 'galería', 'fotos', 'hover', 'franjas'],
  license: 'own',
  author: { name: 'SergiCD', url: 'https://github.com/SergiCD' },
  props: [
    {
      name: 'expand',
      type: 'number',
      default: 4,
      min: 2,
      max: 8,
      description: 'Cuántas veces más ancha es la franja abierta que una cerrada.',
    },
    {
      name: 'gap',
      type: 'number',
      default: 8,
      min: 0,
      max: 20,
      description: 'Separación entre franjas, en píxeles.',
    },
    {
      name: 'corner',
      type: 'number',
      default: 16,
      min: 0,
      max: 28,
      description: 'Radio de las esquinas de cada franja, en píxeles.',
    },
    { name: 'labels', type: 'boolean', default: true, description: 'Muestra el título en la franja abierta.' },
  ],
}
