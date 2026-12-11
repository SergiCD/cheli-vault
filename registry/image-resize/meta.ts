import type { ComponentMeta } from '../types'

export const meta: ComponentMeta = {
  slug: 'image-resize',
  name: 'Image resize',
  description:
    'Una imagen cuadrada que cambia a horizontal o vertical desde una píldora: el marco no salta, se estira con un muelle y se asienta.',
  tags: ['imagen', 'formato', 'aspect ratio', 'muelle', 'selector'],
  license: 'own',
  author: { name: 'SergiCD', url: 'https://github.com/SergiCD' },
  props: [
    {
      name: 'defaultRatio',
      type: 'select',
      default: 'square',
      options: ['landscape', 'square', 'portrait'],
      description: 'El formato con el que empieza.',
    },
    {
      name: 'size',
      type: 'number',
      default: 320,
      min: 200,
      max: 400,
      step: 10,
      description: 'Lado largo de los formatos horizontal y vertical, en píxeles.',
    },
    {
      name: 'bounce',
      type: 'number',
      default: 0.5,
      min: 0,
      max: 1,
      step: 0.1,
      description: 'Cuánto se pasa de su nueva forma antes de asentarse.',
    },
    { name: 'corner', type: 'number', default: 28, min: 0, max: 48, description: 'Radio de las esquinas, en píxeles.' },
  ],
}
