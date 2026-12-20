import type { ComponentMeta } from '../types'

export const meta: ComponentMeta = {
  slug: 'password-strength',
  name: 'Password strength',
  description:
    'Una cerradura abierta en corte: cada regla que cumple la contraseña levanta un pin hasta la línea de corte. Con los cuatro arriba, el bombín gira y la cerradura dice «Segura».',
  tags: ['contraseña', 'password', 'seguridad', 'registro', 'formulario', 'input'],
  license: 'own',
  author: { name: 'SergiCD', url: 'https://github.com/SergiCD' },
  props: [
    {
      name: 'min',
      type: 'number',
      default: 8,
      min: 6,
      max: 16,
      description: 'Cuántos caracteres pide el primer pin.',
    },
  ],
}
