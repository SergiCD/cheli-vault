import type { ComponentMeta } from '../types'

export const meta: ComponentMeta = {
  slug: 'pin-pad',
  name: 'PIN pad',
  description:
    'Un teclado de móvil para el PIN: las teclas se hunden con una onda, los puntos se llenan y, al acertar, el candado se abre.',
  tags: ['teclado', 'pin', 'contraseña', 'candado', 'formulario'],
  license: 'own',
  author: { name: 'SergiCD', url: 'https://github.com/SergiCD' },
  props: [
    {
      name: 'pin',
      type: 'string',
      default: '2580',
      description: 'El PIN que abre el candado; su largo marca los puntos.',
    },
    {
      name: 'letters',
      type: 'boolean',
      default: true,
      description: 'Muestra las letras bajo los números, como un móvil.',
    },
  ],
}
