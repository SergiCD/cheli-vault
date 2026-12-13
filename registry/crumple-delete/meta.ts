import type { ComponentMeta } from '../types'

export const meta: ComponentMeta = {
  slug: 'crumple-delete',
  name: 'Crumple delete',
  description:
    'Borrar una nota como en la vida real: el papel se arruga en tres apretones, salta y cae en la papelera. Si lo deshaces, la bola sale volando y se abre, pero el papel se queda arrugado.',
  tags: ['borrar', 'eliminar', 'papelera', 'papel', 'arrugar', 'nota', 'deshacer'],
  license: 'own',
  author: { name: 'SergiCD', url: 'https://github.com/SergiCD' },
  props: [
    { name: 'title', type: 'string', default: 'Idea brillante', description: 'El título de la nota.' },
    {
      name: 'text',
      type: 'string',
      default: 'Un tostador que te manda un correo cuando el pan está listo.',
      description: 'Lo que dice.',
    },
    { name: 'date', type: 'string', default: 'Martes, 3:42', description: 'La letra pequeña del final.' },
    { name: 'speed', type: 'number', default: 1, min: 0.2, max: 2, step: 0.1, description: 'Lo rápido que va todo.' },
  ],
}
