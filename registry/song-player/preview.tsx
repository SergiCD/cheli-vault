import type { ComponentProps } from 'react'
import { type Song, SongPlayer } from './SongPlayer'
import './SongPlayer.css'

// Music and covers made for the library, so there is nobody to ask for permission.
const SONGS: readonly Song[] = [
  { title: 'Marea baja', artist: 'Grafito', length: 34, cover: '/img/art-folds.jpg', src: '/audio/song-player-1.m4a' },
  { title: 'Duna norte', artist: 'Vega', length: 34, cover: '/img/art-dunes.jpg', src: '/audio/song-player-2.m4a' },
  { title: 'Deshielo', artist: 'Litoral', length: 29, cover: '/img/art-ice.jpg', src: '/audio/song-player-3.m4a' },
]

// The settings panel on the detail page passes the props it is tuning.
export default function Preview(props: Partial<ComponentProps<typeof SongPlayer>>) {
  return <SongPlayer songs={SONGS} {...props} />
}
