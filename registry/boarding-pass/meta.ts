import type { ComponentMeta } from '../types'

export const meta: ComponentMeta = {
  slug: 'boarding-pass',
  name: 'Boarding pass',
  description:
    'Una tarjeta de embarque troquelada: tira del resguardo y el papel se abre agujero a agujero mientras se curva. Al soltarlo, cae revoloteando como una hoja.',
  tags: ['billete', 'ticket', 'arrancar', 'papel', 'arrastrar', 'viaje'],
  license: 'own',
  author: { name: 'SergiCD', url: 'https://github.com/SergiCD' },
  props: [
    { name: 'from', type: 'string', default: 'BCN', description: 'Aeropuerto de salida.' },
    { name: 'to', type: 'string', default: 'TYO', description: 'Aeropuerto de llegada.' },
    { name: 'flight', type: 'string', default: 'BN 204', description: 'Número de vuelo.' },
    { name: 'gate', type: 'string', default: '12', description: 'Puerta de embarque.' },
    { name: 'boards', type: 'string', default: '09:40', description: 'Hora de embarque.' },
    { name: 'seat', type: 'string', default: '3A', description: 'Asiento, en el resguardo.' },
  ],
}
