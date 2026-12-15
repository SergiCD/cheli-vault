import type { ComponentMeta } from '../types'

export const meta: ComponentMeta = {
  slug: 'search-bar',
  name: 'Search bar',
  description:
    'Un botón redondo que se estira hasta ser la barra: el mango de la lupa se suelta y es el cursor. Al cerrar, la lente se come lo escrito.',
  tags: ['buscador', 'búsqueda', 'lupa', 'input', 'autocompletar', 'formulario'],
  license: 'own',
  author: { name: 'SergiCD', url: 'https://github.com/SergiCD' },
  props: [
    { name: 'placeholder', type: 'string', default: 'Buscar', description: 'El texto que invita a escribir.' },
    { name: 'most', type: 'number', default: 3, min: 1, max: 5, description: 'Cuántos resultados enseña.' },
    {
      name: 'bounce',
      type: 'number',
      default: 50,
      min: 0,
      max: 100,
      description: 'Cuánto se pasa de largo al abrirse.',
    },
  ],
}
