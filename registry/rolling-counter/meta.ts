import type { ComponentMeta } from '../types'

export const meta: ComponentMeta = {
  slug: 'rolling-counter',
  name: 'Rolling counter',
  description: 'Un número entre un menos y un más cuyas cifras ruedan como un cuentakilómetros.',
  tags: ['número', 'contador', 'animación'],
  license: 'MIT',
  author: { name: 'Lorenzo Cabra (Bencho)', url: 'https://bencho.dev' },
  props: [
    {
      name: 'bounce',
      type: 'number',
      default: 45,
      min: 0,
      max: 100,
      description: 'Cuánto rebota una cifra al llegar.',
    },
    {
      name: 'stagger',
      type: 'number',
      default: 45,
      min: 0,
      max: 120,
      description: 'Milisegundos entre una columna y la siguiente.',
    },
    {
      name: 'blur',
      type: 'number',
      default: 50,
      min: 0,
      max: 100,
      description: 'Cuánto se difumina una cifra al girar.',
    },
    { name: 'corner', type: 'number', default: 16, min: 0, max: 28, description: 'Radio de las esquinas, en píxeles.' },
  ],
}
