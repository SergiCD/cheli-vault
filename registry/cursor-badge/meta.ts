import type { ComponentMeta } from '../types'

export const meta: ComponentMeta = {
  slug: 'cursor-badge',
  name: 'Cursor badge',
  description:
    'La foto de un proyecto con el botón en el cursor: la flecha de la esquina vuela hasta él, abre su texto en anillo y, al pulsar, el proyecto se despliega desde el propio botón.',
  tags: ['cursor', 'botón', 'texto circular', 'portfolio', 'proyecto', 'galería'],
  license: 'own',
  madeFor: "Unta'l",
  author: { name: 'SergiCD', url: 'https://github.com/SergiCD' },
  props: [
    {
      name: 'label',
      type: 'string',
      default: 'Ver proyecto',
      description: 'El texto que gira alrededor de la flecha.',
    },
    {
      name: 'closeLabel',
      type: 'string',
      default: 'Cerrar',
      description: 'El texto del anillo con el proyecto abierto.',
    },
    { name: 'title', type: 'string', default: 'Mar de arena', description: 'El título del proyecto.' },
    { name: 'kicker', type: 'string', default: 'Fotografía, 2026', description: 'La línea corta sobre el título.' },
    {
      name: 'text',
      type: 'string',
      default: 'Una semana siguiendo la luz entre los arcos de piedra del desierto.',
      description: 'La descripción del proyecto.',
    },
    { name: 'image', type: 'string', default: '/img/cursor-badge.jpg', description: 'La foto del proyecto.' },
    {
      name: 'size',
      type: 'number',
      default: 116,
      min: 88,
      max: 148,
      description: 'Diámetro del botón sobre el cursor, en píxeles.',
    },
    {
      name: 'stiffness',
      type: 'number',
      default: 190,
      min: 60,
      max: 500,
      step: 10,
      description: 'Rigidez del muelle: más alto se pega al cursor, más bajo va a remolque.',
    },
  ],
}
