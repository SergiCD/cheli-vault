import type { ComponentProps } from 'react'
import { type Caller, JoinCall } from './JoinCall'
import './JoinCall.css'

const PEOPLE: readonly Caller[] = [
  { name: 'Nora', photo: '/img/art-folds.jpg' },
  { name: 'Marc', photo: '/img/art-terraces.jpg' },
  { name: 'Lía', photo: '/img/art-bloom.jpg' },
]
const ME: Caller = { name: 'Sergi', photo: '/img/art-ice.jpg' }

/** Who has the word in each stretch of the made-up conversation. 3 is you. */
const TURNS = [0, 0, 2, -1, 1, 1, 0, 3, -1, 2, 2, 1]

/** A made-up conversation. In a real call, the level of each microphone. */
function chatter(person: number, seconds: number) {
  const turn = Math.floor(seconds / 1.7)
  if (TURNS[turn % TURNS.length] !== person) return 0
  const t = seconds % 1.7
  const syllables = Math.abs(Math.sin(t * 9.5 + person)) * 0.6 + Math.abs(Math.sin(t * 15.1 + turn)) * 0.4
  return (0.35 + syllables * 0.65) * Math.min(1, t * 7, (1.7 - t) * 7)
}

// The settings panel on the detail page passes the props it is tuning.
export default function Preview(props: Partial<ComponentProps<typeof JoinCall>>) {
  return <JoinCall people={PEOPLE} me={ME} voice={chatter} {...props} />
}
