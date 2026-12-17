import type { ComponentMeta } from '../types'

export const meta: ComponentMeta = {
  slug: 'toast-stack',
  name: 'Toast stack',
  description:
    'Los avisos suben a una pila donde los anteriores asoman por detrás. Al pasar el cursor se abre en lista; desliza uno a un lado para tirarlo.',
  tags: ['toast', 'avisos', 'notificaciones', 'pila', 'deslizar', 'snackbar'],
  license: 'own',
  author: { name: 'SergiCD', url: 'https://github.com/SergiCD' },
  props: [
    {
      name: 'duration',
      type: 'number',
      default: 5,
      min: 2,
      max: 12,
      description: 'Segundos que dura un aviso nuevo antes de irse solo.',
    },
    { name: 'expand', type: 'boolean', default: false, description: 'Deja la pila abierta en lista.' },
  ],
}
