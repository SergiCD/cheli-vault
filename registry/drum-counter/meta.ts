import type { ComponentMeta } from '../types'

export const meta: ComponentMeta = {
  slug: 'drum-counter',
  name: 'Drum counter',
  description:
    'Un número impreso en tambores, como un cuentakilómetros: pulsa, mantén pulsado o gira cada cifra con el dedo.',
  tags: ['número', 'contador', 'cantidad', 'cuentakilómetros'],
  license: 'own',
  author: { name: 'SergiCD', url: 'https://github.com/SergiCD' },
  props: [
    {
      name: 'bounce',
      type: 'number',
      default: 45,
      min: 0,
      max: 100,
      description: 'Cuánto se balancea un tambor al parar.',
    },
    {
      name: 'stagger',
      type: 'number',
      default: 45,
      min: 0,
      max: 120,
      description: 'Milisegundos que tarda en arrancar cada tambor tras el de su derecha.',
    },
    {
      name: 'blur',
      type: 'number',
      default: 40,
      min: 0,
      max: 100,
      description: 'Cuánto se difumina un tambor al girar deprisa.',
    },
    { name: 'corner', type: 'number', default: 22, min: 0, max: 30, description: 'Radio de las esquinas, en píxeles.' },
  ],
}
