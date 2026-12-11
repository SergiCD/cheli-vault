import type { ComponentMeta } from '../types'

export const meta: ComponentMeta = {
  slug: 'thermal-grid',
  name: 'Thermal grid',
  description:
    'Una rejilla de puntos vista con cámara térmica: donde está el calor, los puntos crecen, se funden entre sí y pasan de azul a rojo.',
  tags: ['térmico', 'metaballs', 'puntos', 'calor', 'canvas', 'cursor'],
  license: 'own',
  author: { name: 'SergiCD', url: 'https://github.com/SergiCD' },
  props: [
    { name: 'cols', type: 'number', default: 9, min: 4, max: 12, description: 'Puntos a lo ancho.' },
    { name: 'rows', type: 'number', default: 3, min: 2, max: 5, description: 'Puntos a lo alto.' },
    { name: 'size', type: 'number', default: 16, min: 10, max: 22, description: 'Radio de un punto frío, en píxeles.' },
    {
      name: 'spread',
      type: 'number',
      default: 1.2,
      min: 0.8,
      max: 3,
      step: 0.1,
      description: 'Hasta dónde llega el calor, en puntos.',
    },
    { name: 'interactive', type: 'boolean', default: true, description: 'El calor sigue al cursor.' },
  ],
}
