import type { ComponentMeta } from '../types'

export const meta: ComponentMeta = {
  slug: 'signature',
  name: 'Ink signature',
  description:
    'Firma con el dedo o el ratón: la tinta brilla mojada y se seca, y al parar el papel se cierra sobre tu firma. Al repetir, el trazo se recoge en una gota.',
  tags: ['firma', 'dibujo', 'formulario', 'tinta'],
  license: 'own',
  author: { name: 'SergiCD', url: 'https://github.com/SergiCD' },
  props: [
    { name: 'pen', type: 'number', default: 45, min: 0, max: 100, description: 'El grosor de la plumilla.' },
    {
      name: 'ink',
      type: 'select',
      options: ['black', 'blue', 'violet'],
      default: 'black',
      description: 'Color de la tinta.',
    },
    {
      name: 'smooth',
      type: 'number',
      default: 50,
      min: 0,
      max: 100,
      description: 'Cuánto calma el temblor de la mano.',
    },
    {
      name: 'rewind',
      type: 'number',
      default: 50,
      min: 0,
      max: 100,
      description: 'Lo deprisa que se recoge el trazo al repetir.',
    },
    { name: 'corner', type: 'number', default: 28, min: 0, max: 40, description: 'Radio del papel, en píxeles.' },
  ],
}
