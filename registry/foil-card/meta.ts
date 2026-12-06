import type { ComponentMeta } from '../types'

export const meta: ComponentMeta = {
  slug: 'foil-card',
  name: 'Foil card',
  description: 'Una carta coleccionable con lámina holográfica: se inclina hacia el cursor y la luz la recorre.',
  tags: ['carta', 'holográfico', 'brillo', 'tilt', 'foil'],
  license: 'own',
  madeFor: 'Ocarina of Time landing',
  author: { name: 'SergiCD', url: 'https://github.com/SergiCD' },
  props: [
    {
      name: 'tilt',
      type: 'number',
      default: 18,
      min: 0,
      max: 30,
      description: 'Cuánto se inclina hacia el cursor, en grados.',
    },
    {
      name: 'shine',
      type: 'number',
      default: 70,
      min: 0,
      max: 100,
      description: 'La fuerza de la luz y de la lámina.',
    },
    {
      name: 'finish',
      type: 'select',
      options: ['Plata', 'Arcoíris'],
      default: 'Arcoíris',
      description: 'Lámina plateada, o con un holograma arcoíris encima.',
    },
  ],
}
