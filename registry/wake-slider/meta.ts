import type { ComponentMeta } from '../types'

export const meta: ComponentMeta = {
  slug: 'wake-slider',
  name: 'Wake slider',
  description: 'Un deslizador hecho de barras que se levantan como una estela cuando lo arrastras deprisa.',
  tags: ['slider', 'deslizador', 'rango'],
  license: 'MIT',
  author: { name: 'Lorenzo Cabra (Bencho)', url: 'https://bencho.dev' },
  props: [
    { name: 'bars', type: 'number', default: 36, min: 12, max: 64, description: 'Cuántas barras forman la pista.' },
    {
      name: 'wake',
      type: 'number',
      default: 60,
      min: 0,
      max: 100,
      description: 'Cuánto suben las barras tras un arrastre rápido.',
    },
  ],
}
