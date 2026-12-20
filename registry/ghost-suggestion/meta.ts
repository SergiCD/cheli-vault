import type { ComponentMeta } from '../types'

export const meta: ComponentMeta = {
  slug: 'ghost-suggestion',
  name: 'Ghost suggestion',
  description:
    'El resto de la dirección espera tras el cursor en tinta aguada. Pulsa Tab y las letras se entintan de izquierda a derecha; con las flechas, las sugerencias ruedan como un tambor.',
  tags: ['autocompletar', 'sugerencia', 'email', 'input', 'formulario', 'teclado'],
  license: 'own',
  author: { name: 'SergiCD', url: 'https://github.com/SergiCD' },
  props: [
    {
      name: 'ink',
      type: 'number',
      default: 35,
      min: 20,
      max: 60,
      description: 'Lo oscura que es la tinta de la sugerencia, en porcentaje.',
    },
  ],
}
