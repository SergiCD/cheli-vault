import type { ComponentMeta } from '../types'

export const meta: ComponentMeta = {
  slug: 'live-pill',
  name: 'Live pill',
  description:
    'Una píldora negra que muestra lo que está pasando (una llamada, un temporizador, una nota de voz) y cambia de forma con muelles. Tócala y se abre con sus controles.',
  tags: ['isla', 'píldora', 'estado', 'llamada', 'temporizador', 'grabar', 'morph', 'actividad'],
  license: 'own',
  author: { name: 'SergiCD', url: 'https://github.com/SergiCD' },
  props: [
    {
      name: 'activity',
      type: 'select',
      options: ['Nada', 'Temporizador', 'Llamada', 'Grabación'],
      default: 'Llamada',
      description: 'Lo que está pasando al aparecer.',
    },
    { name: 'caller', type: 'string', default: 'Marta Ruiz', description: 'Quién llama.' },
    {
      name: 'bounce',
      type: 'number',
      default: 50,
      min: 0,
      max: 100,
      description: 'Cuánto se pasa y rebota la píldora al cambiar de forma.',
    },
  ],
}
