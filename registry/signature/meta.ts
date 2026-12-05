import type { ComponentMeta } from '../types'

export const meta: ComponentMeta = {
  slug: 'signature',
  name: 'Signature pad',
  description: 'Firma con el dedo o el ratón: el trazo adelgaza con la velocidad y Borrar lo deshace paso a paso.',
  tags: ['firma', 'dibujo', 'formulario'],
  license: 'MIT',
  author: { name: 'Lorenzo Cabra (Bencho)', url: 'https://bencho.dev' },
  props: [
    { name: 'pen', type: 'number', default: 40, min: 0, max: 100, description: 'How heavy the nib is.' },
    { name: 'ink', type: 'select', options: ['Black', 'Blue'], default: 'Black', description: 'Ink colour.' },
    {
      name: 'smooth',
      type: 'number',
      default: 50,
      min: 0,
      max: 100,
      description: 'How much of the hand’s wobble is taken out.',
    },
    { name: 'rewind', type: 'number', default: 50, min: 0, max: 100, description: 'How fast Clear un-draws.' },
    { name: 'corner', type: 'number', default: 20, min: 0, max: 28, description: 'Corner radius in pixels.' },
  ],
}
