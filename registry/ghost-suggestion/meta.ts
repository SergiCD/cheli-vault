import type { ComponentMeta } from '../types'

export const meta: ComponentMeta = {
  slug: 'ghost-suggestion',
  name: 'Ghost suggestion',
  description:
    'El campo «Para» de un mensaje nuevo: el resto de la dirección espera tras el cursor en tinta aguada y, debajo, los contactos giran en un tambor con las flechas o la rueda. Pulsa Tab y las letras se entintan de izquierda a derecha.',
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
