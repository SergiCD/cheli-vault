import { type KeyboardEvent, type PointerEvent, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { SkipBack, SkipForward } from 'lucide-react'
import {
  BARS,
  cardAt,
  clock,
  coverAt,
  facing,
  glyph,
  partsAt,
  pull,
  type Spring,
  STAGE,
  waveform,
  waveHeight,
  wrap,
} from './player'

/*
 * Song player: a small player with everything at hand. Press the cover and it
 * grows until it is the player, and the rest moves out of its way. The songs
 * live on the sides of the cover: changing song turns it over. While it
 * plays, the line under the title opens into the song's waveform, and the bars
 * move with it; paused, they close back into a plain line.
 */

export interface Song {
  title: string
  artist: string
  /** Seconds. */
  length: number
  cover: string
  /** The sound. Without one, the player only keeps time. */
  src?: string
}

interface SongPlayerProps {
  songs: readonly Song[]
  /** Start as the big player. */
  big?: boolean
  /** 0 to 100. */
  volume?: number
  onChange?: (index: number) => void
}

const spring = (at: number): Spring => ({ at, speed: 0 })

export function SongPlayer({ songs, big = false, volume = 70, onChange }: SongPlayerProps) {
  const [index, setIndex] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [open, setOpen] = useState(big)
  const card = useRef<HTMLDivElement>(null)
  const cover = useRef<HTMLButtonElement>(null)
  const words = useRef<HTMLDivElement>(null)
  const line = useRef<HTMLDivElement>(null)
  const wave = useRef<HTMLElement>(null)
  const times = useRef<HTMLSpanElement>(null)
  const keys = useRef<HTMLDivElement>(null)
  const icon = useRef<SVGPathElement>(null)
  const m = useRef({
    raf: 0,
    last: 0,
    sound: null as HTMLAudioElement | null,
    playing: false,
    open: big,
    /** Where the song is, in seconds, and whether a finger is moving it. */
    time: 0,
    held: false,
    index: 0,
    /** Which side of the cover we asked for, and the song on every side. */
    side: 0,
    sides: new Map([[0, 0]]),
    card: spring(+big),
    face: spring(+big),
    parts: spring(+big),
    turn: spring(0),
    lift: spring(0),
    icon: spring(0),
    nudge: spring(0),
    /** 0 is the plain line, 1 the full waveform. */
    wave: spring(0),
    still: false,
  })

  function paint() {
    const s = m.current
    const { length } = songs[s.index]
    const [box, pic, at] = [cardAt(s.card.at), coverAt(s.face.at), partsAt(s.parts.at)]
    if (!card.current || !cover.current || !words.current || !line.current || !keys.current) return
    card.current.style.cssText = `width:${box.w.toFixed(2)}px;height:${box.h.toFixed(2)}px;border-radius:${box.r.toFixed(1)}px;transform:translate(${box.x.toFixed(2)}px,${box.y.toFixed(2)}px)`
    const { side, angle } = facing(s.turn.at)
    const edge = Math.abs(Math.sin((angle * Math.PI) / 180))
    const size = (0.95 + s.lift.at * 0.05) * (1 - edge * 0.08)
    cover.current.style.cssText = `width:${pic.size.toFixed(2)}px;height:${pic.size.toFixed(2)}px;border-radius:${pic.r.toFixed(1)}px;transform:translate(${pic.x.toFixed(2)}px,${pic.y.toFixed(2)}px) perspective(${(pic.size * 3.4).toFixed(0)}px) rotateY(${angle.toFixed(2)}deg) scale(${size.toFixed(4)});--edge:${edge.toFixed(3)}`
    for (const img of cover.current.querySelectorAll('img'))
      img.toggleAttribute('data-on', +img.dataset.song! === s.sides.get(side))
    words.current.style.transform = `translate(${at.words.x.toFixed(2)}px,${at.words.y.toFixed(2)}px) scale(${at.words.scale.toFixed(3)})`
    line.current.style.transform = `translate(${at.line.x.toFixed(2)}px,${at.line.y.toFixed(2)}px)`
    line.current.style.width = `${at.line.w.toFixed(2)}px`
    line.current.style.setProperty('--done', (s.time / length).toFixed(4))
    line.current.style.setProperty('--open', Math.max(0, Math.min(1, s.parts.at * 2 - 1)).toFixed(3))
    line.current.style.setProperty('--wave', Math.max(0, s.wave.at).toFixed(3))
    if (wave.current) {
      const shape = waveform(s.index)
      const tall = waveHeight(s.parts.at) - 6
      const done = s.time / length
      Array.from(wave.current.children as HTMLCollectionOf<HTMLElement>).forEach((bar, k) => {
        // each bar breathes at its own pace while the song plays
        const live = s.still ? 1 : 0.62 + 0.38 * Math.sin(s.time * (6.3 + (k % 5) * 1.1) + k * 1.7)
        bar.style.height = `${(6 + Math.max(0, s.wave.at) * tall * shape[k] * live).toFixed(2)}px`
        bar.toggleAttribute('data-on', (k + 0.5) / BARS <= done)
      })
    }
    if (times.current && times.current.textContent !== clock(s.time)) {
      times.current.textContent = clock(s.time)
      line.current.setAttribute('aria-valuenow', String(Math.round(s.time)))
      line.current.setAttribute('aria-valuetext', clock(s.time))
    }
    const [back, main, next] = keys.current.children as unknown as HTMLElement[]
    const key = (el: HTMLElement, dx: number) => {
      el.style.transform = `translate(${(at.keys.x + dx).toFixed(2)}px,${at.keys.y.toFixed(2)}px) translate(-50%,-50%) scale(${at.keys.scale.toFixed(3)})`
    }
    key(back, -at.keys.apart + Math.min(0, s.nudge.at))
    key(main, 0)
    key(next, at.keys.apart + Math.max(0, s.nudge.at))
    icon.current?.setAttribute('d', glyph(s.icon.at))
  }

  function run() {
    const s = m.current
    if (s.raf) return
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    s.still = still
    s.last = 0
    const tick = (now: number) => {
      const step = s.last ? Math.min(0.05, (now - s.last) / 1000) : 1 / 60
      s.last = now
      if (s.playing && !s.held) {
        s.time = s.sound?.src ? s.sound.currentTime : s.time + step
        if (s.time >= songs[s.index].length - 0.02) change(1)
      }
      let moving = false
      for (let left = step; left > 0; left -= 1 / 120) {
        const dt = still ? 0 : 1 / 120
        const goals = [
          [s.card, +s.open, 210, 23],
          [s.face, +s.open, 240, 22],
          // closing, the card must not shut on them
          [s.parts, +s.open, s.open ? 170 : 290, s.open ? 21 : 29],
          [s.lift, +s.playing, 260, 15],
          [s.icon, +s.playing, 420, 30],
          [s.nudge, 0, 520, 20],
          [s.wave, +s.playing, 150, 13],
        ] as const
        moving = pull(s.turn, s.side * 180, 95, 14, dt, 0.1)
        for (const [it, goal, stiff, drag] of goals) {
          if (still) it.at = goal
          else if (pull(it, goal, stiff, drag, dt)) moving = true
        }
        if (still) {
          s.turn.at = s.side * 180
          moving = false
        }
      }
      paint()
      s.raf = moving || s.playing ? requestAnimationFrame(tick) : 0
    }
    s.raf = requestAnimationFrame(tick)
  }

  function sing(on: boolean) {
    const s = m.current
    s.playing = on
    setPlaying(on)
    const { src } = songs[s.index]
    if (src && on) {
      s.sound ??= new Audio()
      if (!s.sound.src.endsWith(src)) s.sound.src = src
      s.sound.volume = volume / 100
      s.sound.currentTime = s.time
      // the browser may refuse to play before the first click
      s.sound.play().catch((error: Error) => error.name === 'NotAllowedError' && sing(false))
    } else s.sound?.pause()
    run()
  }

  function change(way: 1 | -1) {
    const s = m.current
    s.nudge.speed = way * 150
    // like any player: back goes to the start first
    const again = way === -1 && s.time > 3
    s.time = 0
    if (!again) {
      s.index = wrap(s.index + way, songs.length)
      s.side += way
      s.sides.set(s.side, s.index)
      setIndex(s.index)
      onChange?.(s.index)
    }
    sing(s.playing)
  }

  function seek(to: number) {
    const s = m.current
    s.time = Math.max(0, Math.min(songs[s.index].length - 0.1, to))
    if (s.sound?.src && !s.held) s.sound.currentTime = s.time
    run()
  }

  useEffect(() => {
    if (m.current.sound) m.current.sound.volume = volume / 100
  }, [volume])

  useLayoutEffect(() => {
    const s = m.current
    if (s.open !== big) {
      s.open = big
      setOpen(big)
      run()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only follows the prop
  }, [big])

  useLayoutEffect(() => {
    const s = m.current
    paint()
    return () => {
      cancelAnimationFrame(s.raf)
      s.raf = 0
      s.sound?.pause()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only places the parts once
  }, [])

  const drag = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    seek(((event.clientX - box.left) / box.width) * songs[index].length)
  }

  const letGo = () => {
    const s = m.current
    if (!s.held) return
    s.held = false
    seek(s.time)
  }

  const onKeyDown = (event: KeyboardEvent) => {
    const { time } = m.current
    const to = { ArrowRight: time + 5, ArrowUp: time + 5, ArrowLeft: time - 5, ArrowDown: time - 5, Home: 0 }[event.key]
    if (to === undefined) return
    event.preventDefault()
    seek(to)
  }

  const song = songs[index]
  return (
    <div className="song" style={{ width: STAGE.w, height: STAGE.h }}>
      <div ref={card} className="song-card" role="group" aria-label="Reproductor">
        <button
          ref={cover}
          type="button"
          className="song-cover"
          aria-expanded={open}
          aria-label={open ? 'Hacer pequeño el reproductor' : 'Ampliar el reproductor'}
          onClick={() => {
            m.current.open = !open
            setOpen(!open)
            run()
          }}
        >
          {songs.map((item, i) => (
            <img key={item.title} data-song={i} src={item.cover} alt="" draggable={false} />
          ))}
        </button>
        <div ref={words} className="song-words" aria-hidden="true">
          {songs.map((item, i) => (
            <p key={item.title} data-on={i === index || undefined}>
              <strong>{item.title}</strong>
              <span>{item.artist}</span>
            </p>
          ))}
        </div>
        <div
          ref={line}
          className="song-line"
          role="slider"
          tabIndex={0}
          aria-label="Posición en la canción"
          aria-valuemin={0}
          aria-valuemax={Math.round(song.length)}
          aria-valuenow={0}
          onPointerDown={(event) => {
            if (event.button !== 0) return
            try {
              event.currentTarget.setPointerCapture(event.pointerId)
            } catch {
              // scripted pointers (the demo) have nothing to capture
            }
            m.current.held = true
            drag(event)
          }}
          onPointerMove={(event) => m.current.held && drag(event)}
          onPointerUp={letGo}
          onPointerCancel={letGo}
          onKeyDown={onKeyDown}
        >
          <i ref={wave}>
            {Array.from({ length: BARS }, (_, k) => (
              <b key={k} />
            ))}
          </i>
          <span ref={times}>0:00</span>
          <span>{clock(song.length)}</span>
        </div>
        <div ref={keys} className="song-keys">
          <button type="button" aria-label="Canción anterior" onClick={() => change(-1)}>
            <SkipBack size={17} strokeWidth={2.2} fill="currentColor" />
          </button>
          <button type="button" aria-label={playing ? 'Pausar' : 'Reproducir'} onClick={() => sing(!playing)}>
            <svg viewBox="0 0 24 24" width={20} height={20} aria-hidden="true">
              <path ref={icon} d={glyph(0)} />
            </svg>
          </button>
          <button type="button" aria-label="Canción siguiente" onClick={() => change(1)}>
            <SkipForward size={17} strokeWidth={2.2} fill="currentColor" />
          </button>
        </div>
      </div>
      <p className="song-live" aria-live="polite">
        {song.title}, de {song.artist}
      </p>
    </div>
  )
}
