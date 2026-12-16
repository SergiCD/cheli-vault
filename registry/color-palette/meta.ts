import type { ComponentMeta } from '../types'

export const meta: ComponentMeta = {
  slug: 'color-palette',
  name: 'Color palette',
  description:
    'Paletas al azar, pero con armonía y contraste medidos. Bloquea los colores que te gustan y los demás suben como pintura. Toca uno para copiarlo.',
  tags: ['color', 'paleta', 'aleatorio', 'diseño', 'contraste', 'armonía', 'generador'],
  license: 'own',
  author: { name: 'SergiCD', url: 'https://github.com/SergiCD' },
  props: [
    {
      name: 'scheme',
      type: 'select',
      options: ['Al azar', 'Análogos', 'Complementarios', 'Tríada', 'Monocromo'],
      default: 'Al azar',
      description: 'Qué armonía siguen las paletas nuevas.',
    },
    {
      name: 'contrast',
      type: 'number',
      default: 4.5,
      min: 3,
      max: 12,
      step: 0.5,
      description: 'El contraste mínimo entre el color más oscuro y el más claro.',
    },
  ],
}
