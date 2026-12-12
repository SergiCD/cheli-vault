import type { ComponentMeta } from '../types'

export const meta: ComponentMeta = {
  slug: 'ring-stamp',
  name: 'Ring stamp',
  description:
    'Un sello redondo con el texto en anillo: gira sin parar, la imagen del centro se inclina hacia el cursor y, al pulsarlo, sella con una onda de tinta que levanta las letras.',
  tags: ['sello', 'texto circular', 'insignia', 'rotación', 'logo'],
  license: 'own',
  madeFor: "Unta'l",
  author: { name: 'SergiCD', url: 'https://github.com/SergiCD' },
  props: [
    {
      name: 'text',
      type: 'string',
      default: 'SERGI CANTERO DIAZ · FRONTEND DEVELOPER · ',
      description: 'Las palabras del anillo; termina con « · » para que no se note la unión.',
    },
    {
      name: 'speed',
      type: 'number',
      default: 20,
      min: 6,
      max: 60,
      description: 'Segundos que tarda en dar una vuelta en reposo.',
    },
    {
      name: 'boost',
      type: 'number',
      default: 4,
      min: 1,
      max: 8,
      description: 'Cuántas veces más rápido gira con el cursor encima.',
    },
    { name: 'color', type: 'color', default: '#17181a', description: 'Color de la tinta.' },
    {
      name: 'image',
      type: 'string',
      default: '/img/ring-stamp.png',
      description: 'Imagen del centro del sello; si la dejas vacía, sale la estrella con el monograma.',
    },
  ],
}
