import type { ComponentProps } from 'react'
import { PhotoSwap, type SwapPhoto } from './PhotoSwap'
import './PhotoSwap.css'

const PHOTOS: readonly SwapPhoto[] = [
  { title: 'Pliegues', src: '/img/art-folds.jpg' },
  { title: 'Dunas', src: '/img/art-dunes.jpg' },
  { title: 'Bancales', src: '/img/art-terraces.jpg' },
  { title: 'Flor', src: '/img/art-bloom.jpg' },
]

// The settings panel on the detail page passes the props it is tuning.
export default function Preview(props: Partial<ComponentProps<typeof PhotoSwap>>) {
  return <PhotoSwap photos={PHOTOS} {...props} />
}
