import type { ComponentMeta } from '../types'

export const meta: ComponentMeta = {
  slug: 'edge-light',
  name: 'Edge light',
  description:
    'Una tarjeta con una luz que corre por su borde detrás del cursor y lo abomba a su paso. Al elegirla, la luz se parte en dos, da la vuelta entera y el borde se queda encendido.',
  tags: ['borde', 'luz', 'hover', 'tarjeta', 'precio', 'plan', 'brillo'],
  license: 'own',
  author: { name: 'SergiCD', url: 'https://github.com/SergiCD' },
  props: [
    {
      name: 'chosen',
      type: 'boolean',
      default: false,
      description: 'Si empieza elegida, con todo el borde encendido.',
    },
    { name: 'color', type: 'color', default: '#ff7a1a', description: 'El color de la luz.' },
    {
      name: 'swell',
      type: 'number',
      default: 9,
      min: 0,
      max: 18,
      description: 'Cuánto se abomba el borde bajo la luz, en píxeles.',
    },
    { name: 'title', type: 'string', default: 'Estudio', description: 'El nombre del plan.' },
    { name: 'price', type: 'string', default: '12 €', description: 'El precio.' },
    { name: 'per', type: 'string', default: 'al mes', description: 'Cada cuánto se paga.' },
  ],
}
