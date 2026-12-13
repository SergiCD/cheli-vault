import type { ComponentProps } from 'react'
import { PhotoPile, type PilePhoto } from './PhotoPile'
import './PhotoPile.css'

const PHOTOS: readonly PilePhoto[] = [
  { title: 'Orquídea', src: '/img/photo-pile-1.jpg' },
  { title: 'Ojos', src: '/img/photo-pile-2.jpg' },
  { title: 'Retrato', src: '/img/photo-pile-3.jpg' },
  { title: 'Amapola', src: '/img/photo-pile-4.jpg' },
  { title: 'Lirio', src: '/img/photo-pile-5.jpg' },
]

// The settings panel on the detail page passes the props it is tuning.
export default function Preview(props: ComponentProps<typeof PhotoPile>) {
  return <PhotoPile photos={PHOTOS} {...props} />
}
