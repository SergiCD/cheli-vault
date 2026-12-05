import type { ComponentMeta } from '../types'

export const meta: ComponentMeta = {
  slug: 'rolling-counter',
  name: 'Rolling counter',
  description: 'Un número entre un menos y un más cuyas cifras ruedan como un cuentakilómetros.',
  tags: ['número', 'contador', 'animación'],
  license: 'MIT',
  author: { name: 'Lorenzo Cabra (Bencho)', url: 'https://bencho.dev' },
  props: [
    { name: 'bounce', type: 'number', default: 45, min: 0, max: 100, description: 'How lively a digit lands.' },
    {
      name: 'stagger',
      type: 'number',
      default: 45,
      min: 0,
      max: 120,
      description: 'Milliseconds between one column and the next.',
    },
    { name: 'blur', type: 'number', default: 50, min: 0, max: 100, description: 'How much a spinning digit smears.' },
    { name: 'corner', type: 'number', default: 16, min: 0, max: 28, description: 'Corner radius in pixels.' },
  ],
}
