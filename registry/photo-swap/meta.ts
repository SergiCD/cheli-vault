import type { ComponentMeta } from '../types'

export const meta: ComponentMeta = {
  slug: 'photo-swap',
  name: 'Photo swap',
  description:
    'Tira de una foto pequeña y crece en tu mano, mientras la grande encoge, la esquiva y vuelve a su hueco. Con un toque lo hacen solas.',
  tags: ['galería', 'fotos', 'miniaturas', 'producto', 'arrastrar'],
  license: 'own',
  author: { name: 'SergiCD', url: 'https://github.com/SergiCD' },
  props: [
    {
      name: 'bounce',
      type: 'number',
      default: 50,
      min: 0,
      max: 100,
      description: 'Lo sueltas que llegan a su sitio.',
    },
  ],
}
