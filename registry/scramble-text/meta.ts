import type { ComponentMeta } from '../types'

export const meta: ComponentMeta = {
  slug: 'scramble-text',
  name: 'Scramble text',
  description:
    'Cada letra pasa por caracteres al azar hasta quedarse en la suya, una tras otra, como un candado que descifra su código.',
  tags: ['texto', 'tipografía', 'animación', 'letras', 'candado'],
  license: 'own',
  madeFor: 'su portfolio',
  author: { name: 'SergiCD', url: 'https://github.com/SergiCD' },
  props: [
    { name: 'text', type: 'string', default: 'Cheli Vault', description: 'El texto que se descifra.' },
    {
      name: 'letterDelay',
      type: 'number',
      default: 60,
      min: 20,
      max: 150,
      description: 'Milisegundos entre que empieza una letra y la siguiente.',
    },
    { name: 'reverse', type: 'boolean', default: false, description: 'Descifra de la última letra a la primera.' },
    { name: 'colors', type: 'boolean', default: true, description: 'Tiñe los caracteres mientras se mezclan.' },
  ],
}
