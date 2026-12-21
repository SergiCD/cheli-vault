import type { ComponentMeta } from '../types'

export const meta: ComponentMeta = {
  slug: 'tag-input',
  name: 'Tag input',
  description:
    'Una tarjeta de etiquetas: escribe y pulsa Enter o coma, la palabra rebota dentro de su píldora y las demás le hacen sitio. Si ya la tienes, vuela hasta su gemela y se funde con ella.',
  tags: ['etiquetas', 'tags', 'chips', 'input', 'formulario', 'filtros'],
  license: 'own',
  author: { name: 'SergiCD', url: 'https://github.com/SergiCD' },
  props: [
    {
      name: 'max',
      type: 'number',
      default: 8,
      min: 3,
      max: 12,
      description: 'Cuántas etiquetas admite como mucho.',
    },
    {
      name: 'color',
      type: 'select',
      options: ['Grises', 'Color'],
      default: 'Grises',
      description: 'Etiquetas en grises o cada una con un punto de color de la paleta.',
    },
  ],
}
