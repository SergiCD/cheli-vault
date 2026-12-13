import type { ComponentMeta } from '../types'

export const meta: ComponentMeta = {
  slug: 'wave-slider',
  name: 'Wave slider',
  description:
    'Un deslizador que flota: el valor es un barco sobre barras que se mueven como el agua. Las olas llegan a los bordes, vuelven y lo mecen al pasar.',
  tags: ['slider', 'olas', 'agua', 'física', 'formulario'],
  license: 'own',
  author: { name: 'SergiCD', url: 'https://github.com/SergiCD' },
  props: [
    { name: 'bars', type: 'number', default: 32, min: 12, max: 64, description: 'Cuántas barras forman el agua.' },
    {
      name: 'wake',
      type: 'number',
      default: 50,
      min: 0,
      max: 100,
      description: 'Cuánta agua mueve el barco. Con 0 queda en calma.',
    },
  ],
}
