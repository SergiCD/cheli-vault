import type { ComponentMeta } from '../types'

export const meta: ComponentMeta = {
  slug: 'hold-button',
  name: 'Hold button',
  description:
    'Un botón para acciones que no se deben hacer sin querer: mantenlo pulsado, se llena y se hunde un poco; si sueltas antes, se vacía.',
  tags: ['botón', 'confirmar', 'mantener', 'borrar', 'input', 'peligro'],
  license: 'own',
  author: { name: 'SergiCD', url: 'https://github.com/SergiCD' },
  props: [
    { name: 'label', type: 'string', default: 'Mantén para borrar', description: 'Lo que dice el botón.' },
    { name: 'done', type: 'string', default: 'Borrado', description: 'Lo que dice al terminar.' },
    {
      name: 'duration',
      type: 'number',
      default: 1.2,
      min: 0.5,
      max: 3,
      step: 0.1,
      description: 'Segundos que hay que mantenerlo pulsado.',
    },
    {
      name: 'tone',
      type: 'select',
      default: 'danger',
      options: ['danger', 'ink'],
      description: 'Rojo para lo que destruye algo, tinta para lo demás.',
    },
    {
      name: 'resetAfter',
      type: 'number',
      default: 2,
      min: 0,
      max: 6,
      description: 'Segundos que se queda hecho antes de volver; 0 lo deja así.',
    },
  ],
}
