import type { ComponentMeta } from '../types'

export const meta: ComponentMeta = {
  slug: 'progress-tracker',
  name: 'Progress tracker',
  description:
    'El seguimiento de un pedido: una gota de tinta se estira hasta el paso siguiente, la línea se llena detrás y cada icono despierta al recibirla. Pulsa un paso o usa las flechas.',
  tags: ['progreso', 'pasos', 'pedido', 'seguimiento', 'estado', 'interfaz'],
  license: 'own',
  author: { name: 'SergiCD', url: 'https://github.com/SergiCD' },
  props: [
    { name: 'step', type: 'number', default: 1, min: 1, max: 4, description: 'El paso en el que está, desde 1.' },
    {
      name: 'interactive',
      type: 'boolean',
      default: true,
      description: 'Si al pulsar un paso se va hasta él; sin ella solo informa.',
    },
  ],
}
