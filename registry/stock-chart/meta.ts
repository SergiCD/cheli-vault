import type { ComponentMeta } from '../types'

export const meta: ComponentMeta = {
  slug: 'stock-chart',
  name: 'Stock chart',
  description:
    'El precio es una cuerda: cambia de periodo y se suelta, tiembla y se vuelve a tensar. Pasa el dedo por encima para leer cualquier momento.',
  tags: ['bolsa', 'gráfico', 'precio', 'datos', 'dashboard', 'línea', 'finanzas'],
  license: 'own',
  author: { name: 'SergiCD', url: 'https://github.com/SergiCD' },
  props: [
    { name: 'name', type: 'string', default: 'Grafito', description: 'De qué es el precio.' },
    {
      name: 'currency',
      type: 'select',
      options: ['EUR', 'USD', 'GBP'],
      default: 'EUR',
      description: 'La moneda del precio.',
    },
    {
      name: 'tremble',
      type: 'number',
      default: 50,
      min: 0,
      max: 100,
      description: 'Cuánto tiembla la cuerda al cambiar de periodo.',
    },
    {
      name: 'color',
      type: 'select',
      options: ['Grises', 'Vivos', 'Pastel'],
      default: 'Vivos',
      description: 'Verde si sube y rosa si baja, en tonos vivos o pastel. En grises, solo tinta.',
    },
  ],
}
