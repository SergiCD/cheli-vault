import type { ComponentProps } from 'react'
import { ElasticCompare } from './ElasticCompare'
import './ElasticCompare.css'

const TAGS = ['Píxeles', 'Cuadro'] as const

// The settings panel on the detail page passes the props it is tuning.
export default function Preview(props: ComponentProps<typeof ElasticCompare>) {
  return (
    <ElasticCompare
      before="/img/elastic-compare-before.jpg"
      after="/img/elastic-compare-after.jpg"
      tags={TAGS}
      {...props}
    />
  )
}
