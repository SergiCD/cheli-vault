import type { ComponentProps } from 'react'
import { ElasticSlider } from './ElasticSlider'
import './ElasticSlider.css'

// The settings panel on the detail page passes the props it is tuning.
export default function Preview(props: ComponentProps<typeof ElasticSlider>) {
  return <ElasticSlider {...props} />
}
