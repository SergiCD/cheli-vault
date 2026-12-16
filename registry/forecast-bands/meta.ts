import type { ComponentMeta } from '../types'

export const meta: ComponentMeta = {
  slug: 'forecast-bands',
  name: 'Forecast bands',
  description:
    'Lo que ya pasó y lo que se espera. Mira hacia el futuro y las bandas de duda se abren como un abanico detrás de tu dedo, más anchas cuanto más lejos.',
  tags: ['gráfico', 'previsión', 'futuro', 'bandas', 'ingresos', 'datos', 'dashboard', 'finanzas'],
  license: 'own',
  author: { name: 'SergiCD', url: 'https://github.com/SergiCD' },
  props: [
    { name: 'title', type: 'string', default: 'Ingresos', description: 'Qué se prevé.' },
    {
      name: 'currency',
      type: 'select',
      options: ['EUR', 'USD', 'GBP'],
      default: 'EUR',
      description: 'La moneda de los valores.',
    },
    {
      name: 'doubt',
      type: 'number',
      default: 5,
      min: 1,
      max: 12,
      description: 'Cuánta duda añade cada mes, en % del valor.',
    },
    {
      name: 'bounce',
      type: 'number',
      default: 50,
      min: 0,
      max: 100,
      description: 'Cuánto aletean las bandas al abrirse.',
    },
    {
      name: 'color',
      type: 'select',
      options: ['Grises', 'Vivos', 'Pastel'],
      default: 'Vivos',
      description: 'La previsión en tonos vivos o pastel. En grises, en tinta como el resto.',
    },
  ],
}
