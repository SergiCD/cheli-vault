import type { ComponentMeta } from '../types'

export const meta: ComponentMeta = {
  slug: 'roll-confirm',
  name: 'Roll to confirm',
  description:
    'Desliza para confirmar con la rueda de una caja fuerte: rueda de verdad, aplasta las letras a su paso y al llegar sus radios forman el tic.',
  tags: ['deslizar', 'confirmar', 'pagar', 'botón', 'slide', 'formulario'],
  license: 'own',
  author: { name: 'SergiCD', url: 'https://github.com/SergiCD' },
  props: [
    { name: 'label', type: 'string', default: 'Desliza para pagar', description: 'El texto del recorrido.' },
    { name: 'done', type: 'string', default: 'Pagado', description: 'El texto al confirmar.' },
    {
      name: 'weight',
      type: 'number',
      default: 40,
      min: 0,
      max: 100,
      description: 'Lo que pesa la rueda: si pesa, vuelve más despacio.',
    },
    {
      name: 'again',
      type: 'number',
      default: 2.6,
      min: 0,
      max: 6,
      step: 0.2,
      description: 'Segundos hasta poder usarlo otra vez. Con 0 se queda confirmado.',
    },
  ],
}
