import type { ComponentMeta } from '../types'

export const meta: ComponentMeta = {
  slug: 'expense-ring',
  name: 'Expense ring',
  description:
    'Los gastos del mes en un anillo. Tira de un trozo hacia fuera, o tócalo, y su importe vuela al centro. Tira de él hacia dentro para soltarlo.',
  tags: ['gráfico', 'donut', 'anillo', 'gastos', 'finanzas', 'presupuesto', 'datos', 'dashboard'],
  license: 'own',
  author: { name: 'SergiCD', url: 'https://github.com/SergiCD' },
  props: [
    { name: 'title', type: 'string', default: 'Gastos', description: 'Qué suma el anillo.' },
    {
      name: 'currency',
      type: 'select',
      options: ['EUR', 'USD', 'GBP'],
      default: 'EUR',
      description: 'La moneda de los importes.',
    },
    {
      name: 'bounce',
      type: 'number',
      default: 50,
      min: 0,
      max: 100,
      description: 'Cuánto rebotan los trozos al salir y al volver.',
    },
    {
      name: 'color',
      type: 'select',
      options: ['Grises', 'Vivos', 'Pastel'],
      default: 'Grises',
      description: 'Un color por gasto, vivo o pastel, en vez de grises.',
    },
  ],
}
