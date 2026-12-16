import type { ComponentMeta } from '../types'

export const meta: ComponentMeta = {
  slug: 'budget-split',
  name: 'Budget split',
  description:
    'Un presupuesto en un medidor de marcas finas. Arrastra el borde de una parte: las marcas se levantan bajo tu mano y las partes de detrás se reparten lo que queda, cada una un poco más tarde, como eslabones.',
  tags: ['presupuesto', 'reparto', 'porcentaje', 'finanzas', 'barra', 'slider', 'datos'],
  license: 'own',
  author: { name: 'SergiCD', url: 'https://github.com/SergiCD' },
  props: [
    { name: 'title', type: 'string', default: 'Presupuesto', description: 'Qué se reparte.' },
    { name: 'total', type: 'number', default: 2400, min: 100, max: 10000, step: 100, description: 'Cuánto hay.' },
    {
      name: 'currency',
      type: 'select',
      options: ['EUR', 'USD', 'GBP'],
      default: 'EUR',
      description: 'La moneda del presupuesto.',
    },
    {
      name: 'least',
      type: 'number',
      default: 5,
      min: 0,
      max: 20,
      description: 'Lo menos que puede tener una parte, en %.',
    },
    {
      name: 'bounce',
      type: 'number',
      default: 50,
      min: 0,
      max: 100,
      description: 'Cuánto rebotan las partes al seguir el borde.',
    },
    {
      name: 'color',
      type: 'select',
      options: ['Grises', 'Vivos', 'Pastel'],
      default: 'Grises',
      description: 'Un color por parte, vivo o pastel, en vez de grises.',
    },
  ],
}
