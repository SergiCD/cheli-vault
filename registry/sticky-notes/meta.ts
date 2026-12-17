import type { ComponentMeta } from '../types'

export const meta: ComponentMeta = {
  slug: 'sticky-notes',
  name: 'Sticky notes',
  description:
    'Notas de papel en un tablero. Al cogerla se levanta y cuelga de tu dedo; si la sueltas con fuerza, se desliza y rebota suave contra el borde.',
  tags: ['notas', 'post-it', 'arrastrar', 'tablero', 'papel', 'física', 'tareas'],
  license: 'own',
  author: { name: 'SergiCD', url: 'https://github.com/SergiCD' },
  props: [
    {
      name: 'swing',
      type: 'number',
      default: 60,
      min: 0,
      max: 100,
      description: 'Cuánto cuelga y se balancea la nota que llevas.',
    },
    {
      name: 'color',
      type: 'select',
      options: ['Grises', 'Color'],
      default: 'Color',
      description: 'Papeles en tonos pálidos de los gráficos o en blancos rotos.',
    },
  ],
}
