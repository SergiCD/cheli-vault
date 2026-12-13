import type { ComponentMeta } from '../types'

export const meta: ComponentMeta = {
  slug: 'like-counter',
  name: 'Like counter',
  description:
    'Un corazón que se llena con cada pulsación: el líquido chapotea, tus likes se suman encima y, al parar, caen en el número y lo hacen rodar. Mantén pulsado para quitarlos.',
  tags: ['like', 'me gusta', 'corazón', 'contador', 'botón', 'input'],
  license: 'own',
  author: { name: 'SergiCD', url: 'https://github.com/SergiCD' },
  props: [
    {
      name: 'count',
      type: 'number',
      default: 1284,
      min: 0,
      max: 9999,
      description: 'Los likes que había antes de los tuyos.',
    },
    {
      name: 'max',
      type: 'number',
      default: 5,
      min: 1,
      max: 20,
      description: 'Cuántos puede dar una persona; con 1 es un like normal.',
    },
    { name: 'label', type: 'string', default: 'Me gusta', description: 'Lo que oyen los lectores de pantalla.' },
  ],
}
