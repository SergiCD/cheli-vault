import type { ComponentMeta } from '../types'

export const meta: ComponentMeta = {
  slug: 'file-upload',
  name: 'File upload',
  description:
    'Una carpeta que se traga tus archivos: levanta la solapa cuando te acercas, el papel salta dentro y se llena mientras sube. Suelta los tuyos, púlsala para elegirlos o prueba con las fotos.',
  tags: ['subir', 'archivo', 'carpeta', 'arrastrar', 'soltar', 'upload', 'input'],
  license: 'own',
  author: { name: 'SergiCD', url: 'https://github.com/SergiCD' },
  props: [
    { name: 'label', type: 'string', default: 'Suelta tus archivos', description: 'Lo que dice la carpeta vacía.' },
    {
      name: 'seconds',
      type: 'number',
      default: 1.6,
      min: 0.4,
      max: 6,
      step: 0.2,
      description: 'Lo que dura la subida de prueba; con `upload` se usa la de verdad.',
    },
  ],
}
