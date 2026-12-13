import type { ComponentProps } from 'react'
import { FileUpload } from './FileUpload'
import './FileUpload.css'

// Three prints to play with; your own files work too and never leave the page.
const SAMPLES = [
  { name: 'pradera.jpg', size: 2_400_000, src: '/img/wobble-lens.jpg' },
  { name: 'canoa.jpg', size: 3_100_000, src: '/img/pixel-compare.jpg' },
  { name: 'montaña.jpg', size: 1_800_000, src: '/img/image-accordion-4.jpg' },
]

// The settings panel on the detail page passes the props it is tuning.
export default function Preview(props: ComponentProps<typeof FileUpload>) {
  return <FileUpload samples={SAMPLES} {...props} />
}
