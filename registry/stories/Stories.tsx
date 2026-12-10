import { type CSSProperties, useRef, useState } from 'react'

/*
 * Stories: a phone-sized story viewer. Each picture plays for a few seconds
 * while its bar fills, then fades into the next. Tap the right side to skip,
 * the left side to go back, and hold anywhere to pause (the bars and captions
 * step aside while you look). Arrow keys and Space work too.
 */

export interface Story {
  src: string
  alt: string
  caption?: string
}

const STORIES: Story[] = [
  { src: '/img/torii-fuji.jpg', alt: 'Un torii rojo con el monte Fuji nevado detrás', caption: 'Primer día: el Fuji' },
  { src: '/img/ginkgo-shrine.jpg', alt: 'Un santuario bajo un ginkgo amarillo', caption: 'Otoño en el santuario' },
  { src: '/img/garden-pagoda.jpg', alt: 'Una pagoda roja en un jardín verde', caption: 'La pagoda del jardín' },
  { src: '/img/moss-guardian.jpg', alt: 'Una estatua de piedra cubierta de musgo', caption: 'El guardián de musgo' },
]

interface StoriesProps {
  stories?: Story[]
  /** Who posted them. */
  author?: string
  /** Seconds each story stays. */
  duration?: number
  /** Length of the fade between stories, in milliseconds. */
  fade?: number
  /** Show each story's caption. */
  captions?: boolean
  className?: string
}

/** A press shorter than this is a tap; longer is a hold that pauses. */
const HOLD_MS = 180

export function Stories({
  stories = STORIES,
  author = 'cheli.vault',
  duration = 5,
  fade = 600,
  captions = true,
  className,
}: StoriesProps) {
  const [index, setIndex] = useState(0)
  // bumps on every change, so the active bar restarts even on the same story
  const [round, setRound] = useState(0)
  const [paused, setPaused] = useState(false)
  const press = useRef({ timer: 0, held: false })
  const count = stories.length

  const go = (next: number) => {
    setIndex(((next % count) + count) % count)
    setRound((r) => r + 1)
  }

  const onPointerDown = () => {
    press.current.held = false
    window.clearTimeout(press.current.timer)
    press.current.timer = window.setTimeout(() => {
      press.current.held = true
      setPaused(true)
    }, HOLD_MS)
  }

  const onPointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    window.clearTimeout(press.current.timer)
    if (press.current.held) {
      press.current.held = false
      setPaused(false)
      return
    }
    // a tap: the left third goes back, the rest goes forward
    const box = event.currentTarget.getBoundingClientRect()
    go(event.clientX - box.left < box.width / 3 ? index - 1 : index + 1)
  }

  const onPointerLeave = () => {
    window.clearTimeout(press.current.timer)
    if (press.current.held) {
      press.current.held = false
      setPaused(false)
    }
  }

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'ArrowRight') go(index + 1)
    else if (event.key === 'ArrowLeft') go(index - 1)
    else if (event.key === ' ') setPaused((p) => !p)
    else return
    event.preventDefault()
  }

  const story = stories[index]

  return (
    <div
      className={['stories', className].filter(Boolean).join(' ')}
      data-paused={paused || undefined}
      style={{ '--duration': `${duration}s`, '--fade': `${fade}ms` } as CSSProperties}
      role="region"
      aria-roledescription="historias"
      aria-label={`Historias de ${author}`}
      tabIndex={0}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerLeave={onPointerLeave}
      onPointerCancel={onPointerLeave}
      onKeyDown={onKeyDown}
      onContextMenu={(event) => event.preventDefault()}
    >
      {stories.map((s, i) => (
        <img
          key={s.src}
          className="stories-photo"
          src={s.src}
          alt={i === index ? s.alt : ''}
          aria-hidden={i !== index || undefined}
          data-on={i === index || undefined}
          draggable={false}
        />
      ))}
      <div className="stories-shade" aria-hidden="true" />

      <div className="stories-chrome">
        <div className="stories-bars" aria-hidden="true">
          {stories.map((s, i) => (
            <span key={s.src} className="stories-bar" data-done={i < index || undefined}>
              {i === index && <span key={round} className="stories-fill" onAnimationEnd={() => go(index + 1)} />}
            </span>
          ))}
        </div>
        <div className="stories-head">
          <span className="stories-avatar" aria-hidden="true">
            {author.charAt(0).toUpperCase()}
          </span>
          <span className="stories-author">{author}</span>
          <span className="stories-time">hace 2 h</span>
        </div>
        {captions && story.caption && (
          <p key={round} className="stories-caption">
            {story.caption}
          </p>
        )}
      </div>

      <p className="stories-sr" aria-live="polite">
        {`Historia ${index + 1} de ${count}${paused ? ', en pausa' : ''}`}
      </p>
    </div>
  )
}
