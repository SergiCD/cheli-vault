import type { ComponentMeta } from '../types'

export const meta: ComponentMeta = {
  slug: 'signature',
  name: 'Signature pad',
  description: 'Firma con el dedo o el ratón: el trazo adelgaza con la velocidad y «Repetir» lo recoge paso a paso.',
  tags: ['firma', 'dibujo', 'formulario'],
  license: 'MIT',
  author: { name: 'Lorenzo Cabra (Bencho)', url: 'https://bencho.dev' },
  props: [
    { name: 'pen', type: 'number', default: 40, min: 0, max: 100, description: 'El grosor de la plumilla.' },
    { name: 'ink', type: 'select', options: ['Black', 'Blue'], default: 'Black', description: 'Color de la tinta.' },
    {
      name: 'smooth',
      type: 'number',
      default: 50,
      min: 0,
      max: 100,
      description: 'Cuánto se suaviza el temblor de la mano.',
    },
    {
      name: 'rewind',
      type: 'number',
      default: 50,
      min: 0,
      max: 100,
      description: 'La velocidad con la que «Repetir» recoge el trazo.',
    },
    { name: 'corner', type: 'number', default: 20, min: 0, max: 28, description: 'Radio de las esquinas, en píxeles.' },
  ],
}
