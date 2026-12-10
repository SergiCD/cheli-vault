import type { ComponentMeta } from '../types'

export const meta: ComponentMeta = {
  slug: 'one-time-code',
  name: 'One-time code',
  description:
    'Casillas para el código que llega por SMS: los dígitos saltan a su sitio y, al acertar, las casillas se funden en una píldora de «Verificado».',
  tags: ['código', 'otp', 'input', 'formulario', 'verificación'],
  license: 'own',
  author: { name: 'SergiCD', url: 'https://github.com/SergiCD' },
  props: [
    {
      name: 'length',
      type: 'number',
      default: 4,
      min: 4,
      max: 6,
      description: 'Cuántos dígitos tiene el código.',
    },
    {
      name: 'corner',
      type: 'number',
      default: 14,
      min: 4,
      max: 28,
      description: 'Radio de las esquinas de cada casilla, en píxeles.',
    },
  ],
}
