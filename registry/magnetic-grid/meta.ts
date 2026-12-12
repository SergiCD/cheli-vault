import type { ComponentMeta } from '../types'

export const meta: ComponentMeta = {
  slug: 'magnetic-grid',
  name: 'Magnetic grid',
  description:
    'Una rejilla de agujas que apuntan al cursor como limaduras alrededor de un imán; al hacer clic, una onda las hace girar en cadena.',
  tags: ['rejilla', 'grid', 'imán', 'cursor', 'canvas', 'onda'],
  license: 'own',
  author: { name: 'SergiCD', url: 'https://github.com/SergiCD' },
  props: [
    { name: 'cols', type: 'number', default: 13, min: 6, max: 18, description: 'Agujas a lo ancho.' },
    { name: 'rows', type: 'number', default: 7, min: 3, max: 10, description: 'Agujas a lo alto.' },
    { name: 'gap', type: 'number', default: 26, min: 18, max: 40, description: 'Distancia entre agujas, en píxeles.' },
    { name: 'length', type: 'number', default: 14, min: 6, max: 22, description: 'Largo de una aguja en reposo.' },
    {
      name: 'stiffness',
      type: 'number',
      default: 140,
      min: 40,
      max: 400,
      step: 10,
      description: 'Rigidez del muelle: más alto gira más rápido, más bajo se balancea.',
    },
    {
      name: 'interactive',
      type: 'boolean',
      default: true,
      description: 'Sigue al cursor y lanza la onda al hacer clic.',
    },
  ],
}
