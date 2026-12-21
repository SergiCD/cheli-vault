import type { ComponentMeta } from '../types'

export const meta: ComponentMeta = {
  slug: 'voice-input',
  name: 'Voice input',
  description:
    'Una tarjeta de chat cuyo campo entero se vuelve grabadora: la grabación lo inunda desde el micro y dibuja tu voz en barras. Desliza a la izquierda para tirarla; al enviarla, la nota sube al hilo como un mensaje.',
  tags: ['voz', 'audio', 'grabar', 'micrófono', 'chat', 'mensaje', 'input'],
  license: 'own',
  author: { name: 'SergiCD', url: 'https://github.com/SergiCD' },
  props: [
    {
      name: 'micro',
      type: 'boolean',
      default: false,
      description: 'Graba con el micro de verdad (pide permiso). Apagado, usa una voz de muestra.',
    },
    {
      name: 'longest',
      type: 'number',
      default: 60,
      min: 10,
      max: 120,
      description: 'Duración máxima de una nota, en segundos.',
    },
  ],
}
