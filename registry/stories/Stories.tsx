import { type CSSProperties, useEffect, useRef, useState } from 'react'

/*
 * Stories: a phone-sized story viewer. Each story, a picture or a muted clip,
 * plays while its bar fills, then fades into the next. Tap the right side to
 * skip, the left side to go back, and hold anywhere to pause (the bars and
 * captions step aside while you look). Arrow keys and Space work too.
 */

export interface Story {
  /** The picture, or the clip's poster when there is a video. */
  src: string
  /** A clip to play instead of the picture; it always plays muted. */
  video?: string
  alt: string
  caption?: string
}

const STORIES: Story[] = [
  {
    src: '/img/stories-1.jpg',
    video: '/img/stories-1.mp4',
    alt: 'Tinta rosa y burdeos abriéndose en el agua',
    caption: 'Tinta en el agua',
  },
  {
    src: '/img/stories-2.jpg',
    video: '/img/stories-2.mp4',
    alt: 'Agua verde con reflejos de luz',
    caption: 'Verde líquido',
  },
  {
    src: '/img/stories-3.jpg',
    video: '/img/stories-3.mp4',
    alt: 'El monte Fuji asomando entre nubes, desde el avión',
    caption: 'El Fuji desde el aire',
  },
  {
    src: '/img/stories-4.jpg',
    video: '/img/stories-4.mp4',
    alt: 'Un arco de piedra en un desierto rojo',
    caption: 'Arco en el desierto',
  },
]

interface StoriesProps {
  stories?: Story[]
  /** Who posted them. */
  author?: string
  /** Seconds each picture stays; a clip stays as long as it lasts. */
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
  const clips = useRef<(HTMLVideoElement | null)[]>([])
  // each clip's own length, once its metadata is in
  const [lengths, setLengths] = useState<Record<number, number>>({})
  const count = stories.length

  // The clip on screen plays from the start, muted; the others wait.
  // Holding pauses it along with its bar. With reduced motion it stays on
  // its first frame.
  useEffect(() => {
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    clips.current.forEach((clip, i) => {
      if (!clip) return
      // the one fading out keeps its last frame; it rewinds when it comes back
      if (i !== index || still || paused) {
        clip.pause()
      } else {
        clip.play().catch(() => {
          /* autoplay refused: the poster stays, the bar still runs */
        })
      }
    })
  }, [index, round, paused])

  useEffect(() => {
    const clip = clips.current[index]
    if (clip) clip.currentTime = 0
  }, [index, round])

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
  const length = story.video && lengths[index] ? lengths[index] : duration

  return (
    <div
      className={['stories', className].filter(Boolean).join(' ')}
      data-paused={paused || undefined}
      style={{ '--duration': `${length}s`, '--fade': `${fade}ms` } as CSSProperties}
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
      {stories.map((s, i) =>
        s.video ? (
          <video
            key={s.src}
            ref={(el) => {
              clips.current[i] = el
            }}
            className="stories-photo"
            src={s.video}
            poster={s.src}
            muted
            playsInline
            preload={Math.abs(i - index) <= 1 ? 'auto' : 'metadata'}
            aria-label={i === index ? s.alt : undefined}
            aria-hidden={i !== index || undefined}
            data-on={i === index || undefined}
            onLoadedMetadata={(event) => {
              const seconds = event.currentTarget.duration
              if (Number.isFinite(seconds)) setLengths((all) => ({ ...all, [i]: seconds }))
            }}
          />
        ) : (
          <img
            key={s.src}
            className="stories-photo"
            src={s.src}
            alt={i === index ? s.alt : ''}
            aria-hidden={i !== index || undefined}
            data-on={i === index || undefined}
            draggable={false}
          />
        ),
      )}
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
