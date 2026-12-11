import type { ComponentMeta } from '../types'

export const meta: ComponentMeta = {
  slug: 'stories',
  name: 'Stories',
  description:
    'Un visor de historias con vídeos sin sonido: cada una se funde en la siguiente mientras su barra se llena. Toca para avanzar o volver y mantén pulsado para pausar.',
  tags: ['historias', 'stories', 'galería', 'fundido', 'móvil'],
  license: 'own',
  author: { name: 'SergiCD', url: 'https://github.com/SergiCD' },
  props: [
    { name: 'author', type: 'string', default: 'cheli.vault', description: 'Quién publica las historias.' },
    {
      name: 'duration',
      type: 'number',
      default: 5,
      min: 2,
      max: 10,
      description: 'Segundos que dura cada foto; los vídeos duran lo que dura el clip.',
    },
    {
      name: 'fade',
      type: 'number',
      default: 600,
      min: 150,
      max: 1500,
      step: 50,
      description: 'Duración del fundido entre historias, en milisegundos.',
    },
    { name: 'captions', type: 'boolean', default: true, description: 'Muestra el texto de cada historia.' },
  ],
}
