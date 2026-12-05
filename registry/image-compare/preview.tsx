import { Compare } from './Compare'
import './Compare.css'

// Bencho's photographs are not part of its licence, so the preview compares
// two flat scenes until we add pictures of our own.
const scene = (background: string) => <div style={{ width: '100%', height: '100%', background }} />

export default function Preview() {
  return (
    <Compare
      before={scene('linear-gradient(160deg, #d6d3cc, #8a877f)')}
      after={scene('linear-gradient(160deg, #f6c177, #e0607e 55%, #3d5a80)')}
      tags={['Antes', 'Después']}
    />
  )
}
