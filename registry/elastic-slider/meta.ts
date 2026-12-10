import type { ComponentMeta } from '../types'

export const meta: ComponentMeta = {
  slug: 'elastic-slider',
  name: 'Elastic slider',
  description:
    'Un slider de volumen con − y +: si tiras más allá del final, la barra se estira como una goma y al soltarla vuelve con un rebote.',
  tags: ['slider', 'input', 'volumen', 'elástico', 'arrastrar'],
  license: 'own',
  author: { name: 'SergiCD', url: 'https://github.com/SergiCD' },
  props: [
    {
      name: 'stretch',
      type: 'number',
      default: 28,
      min: 0,
      max: 60,
      description: 'Cuánto puede estirarse la barra más allá de un extremo, en píxeles.',
    },
    {
      name: 'step',
      type: 'number',
      default: 10,
      min: 1,
      max: 25,
      description: 'Cuánto mueven los botones − y + y las flechas del teclado.',
    },
    { name: 'showValue', type: 'boolean', default: true, description: 'Muestra el valor encima de la barra.' },
  ],
}
