import type { ComponentMeta } from '../types'

export const meta: ComponentMeta = {
  slug: 'elastic-slider',
  name: 'Elastic slider',
  description:
    'Una píldora con su nombre dentro y el valor al final: si tiras más allá del extremo se estira y se aplasta como una goma, y al soltarla vuelve rebotando.',
  tags: ['slider', 'input', 'volumen', 'elástico', 'arrastrar'],
  license: 'own',
  author: { name: 'SergiCD', url: 'https://github.com/SergiCD' },
  props: [
    { name: 'label', type: 'string', default: 'Volumen', description: 'El nombre que va dentro de la píldora.' },
    {
      name: 'stretch',
      type: 'number',
      default: 70,
      min: 0,
      max: 120,
      description: 'Cuánto puede estirarse más allá de un extremo, en píxeles.',
    },
    {
      name: 'step',
      type: 'number',
      default: 5,
      min: 1,
      max: 25,
      description: 'Cuánto lo mueve cada flecha del teclado.',
    },
  ],
}
