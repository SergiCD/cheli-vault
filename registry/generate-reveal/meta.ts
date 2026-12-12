import type { ComponentMeta } from '../types'

export const meta: ComponentMeta = {
  slug: 'generate-reveal',
  name: 'Generate reveal',
  description:
    'Pulsa el papel y cae una gota de tinta: la mancha empapa la hoja con su borde irregular y, por detrás, va saliendo la foto. Ninguna mancha es igual.',
  tags: ['cargando', 'generar', 'imagen', 'tinta', 'papel', 'revelado', 'loader'],
  license: 'own',
  author: { name: 'SergiCD', url: 'https://github.com/SergiCD' },
  props: [
    {
      name: 'pace',
      type: 'number',
      default: 5,
      min: 2,
      max: 10,
      description: 'Segundos desde que pulsas hasta la foto terminada.',
    },
    {
      name: 'spread',
      type: 'number',
      default: 60,
      min: 0,
      max: 100,
      description: 'Lo irregular que es la mancha: de un círculo limpio a hilos largos.',
    },
    { name: 'color', type: 'color', default: '#2746c9', description: 'El color de la tinta.' },
  ],
}
