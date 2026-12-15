import type { ComponentMeta } from '../types'

export const meta: ComponentMeta = {
  slug: 'song-player',
  name: 'Song player',
  description:
    'Un reproductor pequeño con todo a mano: pulsa la portada y crece hasta ser el reproductor. Al cambiar de canción, se da la vuelta.',
  tags: ['música', 'audio', 'reproductor', 'canción', 'portada', 'spotify'],
  license: 'own',
  author: { name: 'SergiCD', url: 'https://github.com/SergiCD' },
  props: [
    { name: 'big', type: 'boolean', default: false, description: 'Empieza con el reproductor grande.' },
    { name: 'volume', type: 'number', default: 70, min: 0, max: 100, description: 'El volumen de la música.' },
  ],
}
