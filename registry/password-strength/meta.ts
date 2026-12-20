import type { ComponentMeta } from '../types'

export const meta: ComponentMeta = {
  slug: 'password-strength',
  name: 'Password strength',
  description:
    'Una tarjeta de registro que dice en grande cuánto se tardaría en adivinar la contraseña. El tiempo rueda letra a letra mientras escribes, y cada regla cumplida rellena su chip y dibuja el tick.',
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
      description: 'Cuántos caracteres pide la primera regla.',
    },
  ],
}
