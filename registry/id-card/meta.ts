import type { ComponentMeta } from '../types'

export const meta: ComponentMeta = {
  slug: 'id-card',
  name: 'ID card',
  description:
    'Una tarjeta de identidad holográfica: se inclina hacia el cursor con un brillo que la recorre y se gira para ver el pase de detrás.',
  tags: ['tarjeta', 'identidad', 'holográfico', 'girar', 'flip', 'tilt'],
  license: 'own',
  author: { name: 'SergiCD', url: 'https://github.com/SergiCD' },
  props: [
    { name: 'name', type: 'string', default: 'CHELI VAULT', description: 'El nombre de la tarjeta.' },
    { name: 'role', type: 'string', default: 'DISEÑADORA', description: 'El oficio que aparece debajo del nombre.' },
    {
      name: 'palette',
      type: 'select',
      options: ['Melocotón', 'Menta', 'Lavanda'],
      default: 'Melocotón',
      description: 'Los colores de la tarjeta.',
    },
    {
      name: 'tilt',
      type: 'number',
      default: 10,
      min: 0,
      max: 20,
      description: 'Cuánto se inclina hacia el cursor, en grados.',
    },
  ],
}
