import type { ComponentMeta } from '../types'

export const meta: ComponentMeta = {
  slug: 'bar-chart',
  name: 'Bar chart',
  description:
    'La barra que tocas engorda, se estira y aparta a las vecinas. Arriba ves su valor y cuánto cambió frente a la anterior.',
  tags: ['gráfico', 'barras', 'datos', 'dashboard', 'ventas', 'meses', 'estadística'],
  license: 'own',
  author: { name: 'SergiCD', url: 'https://github.com/SergiCD' },
  props: [
    { name: 'title', type: 'string', default: 'Ventas', description: 'Qué se cuenta.' },
    {
      name: 'currency',
      type: 'select',
      options: ['EUR', 'USD', 'GBP'],
      default: 'EUR',
      description: 'La moneda de los valores.',
    },
    {
      name: 'swell',
      type: 'number',
      default: 60,
      min: 0,
      max: 100,
      description: 'Cuánto engorda la barra que tocas.',
    },
    {
      name: 'color',
      type: 'select',
      options: ['Grises', 'Vivos', 'Pastel'],
      default: 'Grises',
      description: 'Las barras en grises, o en tonos vivos o pastel.',
    },
  ],
}
