import { type CSSProperties, type PointerEvent, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { SAMPLE_MS, cancelling, clock, fakeLevel, level, rubber, squeeze } from './wave'

/*
 * Voice input: a chat card whose whole message field turns into the
 * recorder. Press the
 * microphone and the recording floods out of it across the field, the words
 * slide away and the field itself draws your voice as bars that scroll in
 * from the right. Hold it and let go to keep the note; tap it and it keeps
 * recording until you stop. While holding, drag to the left and the strip
 * stretches like rubber towards a bin; let go past the bin and the waveform
 * crumples into it. When you stop, the strip settles into a voice note with
 * play, its length, discard and send. Sent, the note rises into the thread
 * above as a message bubble. Under the pointer the microphone tips and three
 * small bars peek out, as if it were already listening.
 */

interface VoiceInputProps {
  /** Record from the real microphone. Off, it plays a stand-in voice so the demo needs no permission. */
  micro?: boolean
  /** Longest note, in seconds. */
  longest?: number
  placeholder?: string
  /** Who the chat is with. */
  contact?: string
  /** The last thing they said. */
  question?: string
  /** Called with the recording (a real one only) and its length when the note is sent. */
  onSend?: (note: { seconds: number; audio?: Blob }) => void
}

type Phase = 'idle' | 'recording' | 'note' | 'denied'

interface Spring {
  at: number
  speed: number
}

function pull(s: Spring, goal: number, stiff: number, drag: number, dt: number) {
  s.speed += ((goal - s.at) * stiff - s.speed * drag) * dt
  s.at += s.speed * dt
  if (Math.abs(goal - s.at) < 0.001 && Math.abs(s.speed) < 0.01) {
    s.at = goal
    s.speed = 0
    return false
  }
  return true
}

const BARS = 34
/** Bars in a sent bubble, and how many bubbles the thread keeps. */
const BUBBLE_BARS = 22
const KEEP = 2

/** A spring from `from` to `to`, sampled every frame of a 60 Hz screen. */
function springPath(from: number, to: number, stiff: number, drag: number): number[] {
  const s = { at: from, speed: 0 }
  const path: number[] = []
  for (let i = 0; i < 240; i++) {
    let moving = true
    for (let k = 0; k < 4; k++) moving = pull(s, to, stiff, drag, 1 / 240)
    path.push(s.at)
    if (!moving) break
  }
  return path
}

interface Sent {
  id: number
  seconds: number
  bars: number[]
}
/** A press shorter than this is a tap: the recording keeps going on its own. */
const TAP_MS = 300
const BAR_STEP = 5

/** Milliseconds on the page's clock, the one requestAnimationFrame uses. */
const stamp = () => performance.now()

const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export function VoiceInput({
  micro = false,
  longest = 60,
  placeholder = 'Escribe un mensaje…',
  contact = 'Yolanda Ruiz',
  question = '¿Me mandas lo que te dijo el cliente?',
  onSend,
}: VoiceInputProps) {
  const [phase, setPhase] = useState<Phase>('idle')
  const [locked, setLocked] = useState(false)
  const [text, setText] = useState('')
  const [bars, setBars] = useState<number[]>([])
  const [seconds, setSeconds] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [news, setNews] = useState('')
  const [sent, setSent] = useState<Sent[]>([])
  const [heard, setHeard] = useState<number | null>(null)
  const thread = useRef<HTMLDivElement>(null)
  const sentCount = useRef(0)

  const root = useRef<HTMLDivElement>(null)
  const flood = useRef<HTMLDivElement>(null)
  const strip = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const timer = useRef<HTMLSpanElement>(null)
  const bin = useRef<HTMLSpanElement>(null)
  const mic = useRef<HTMLButtonElement>(null)
  const note = useRef<HTMLDivElement>(null)

  const m = useRef({
    raf: 0,
    last: 0,
    phase: 'idle' as Phase,
    flood: { at: 0, speed: 0 },
    pullX: { at: 0, speed: 0 },
    dx: 0,
    holding: false,
    startX: 0,
    downAt: 0,
    startedAt: 0,
    sampledAt: 0,
    levels: [] as number[],
    centre: { x: 0, y: 0, r: 0 },
    ink: '#fff',
    analyser: null as AnalyserNode | null,
    samples: new Uint8Array(512),
    stream: null as MediaStream | null,
    context: null as AudioContext | null,
    recorder: null as MediaRecorder | null,
    chunks: [] as Blob[],
    audio: null as Blob | null,
    player: null as HTMLAudioElement | null,
    cancelled: false,
    /** The click that follows a pointer press was already handled by it. */
    pressed: false,
  })

  /* ── drawing ─────────────────────────────────────────── */

  const draw = (now: number) => {
    const s = m.current
    const board = canvas.current
    if (!board) return
    const ratio = window.devicePixelRatio || 1
    const w = board.clientWidth
    const h = board.clientHeight
    if (board.width !== Math.round(w * ratio)) {
      board.width = Math.round(w * ratio)
      board.height = Math.round(h * ratio)
    }
    const pen = board.getContext('2d')
    if (!pen) return
    pen.setTransform(ratio, 0, 0, ratio, 0, 0)
    pen.clearRect(0, 0, w, h)
    pen.fillStyle = s.ink
    // The newest bar sits at the right edge and the rest scroll left between samples.
    const shift = Math.min(1, (now - s.sampledAt) / SAMPLE_MS) * BAR_STEP
    const count = Math.ceil(w / BAR_STEP) + 1
    const recent = s.levels.slice(-count)
    recent.forEach((value, i) => {
      const x = w - (recent.length - i) * BAR_STEP - shift + BAR_STEP
      const bar = Math.max(3, value * h)
      pen.beginPath()
      pen.roundRect(x, (h - bar) / 2, 3, bar, 1.5)
      pen.fill()
    })
  }

  const paint = (now: number) => {
    const s = m.current
    const { x, y, r } = s.centre
    if (flood.current) flood.current.style.clipPath = `circle(${s.flood.at * r}px at ${x}px ${y}px)`
    const away = Math.min(1, s.flood.at * 1.6)
    root.current?.style.setProperty('--away', String(away))
    const pulled = s.pullX.at
    if (strip.current) strip.current.style.translate = `${pulled}px 0`
    if (bin.current) {
      const amount = cancelling(pulled)
      bin.current.style.opacity = String(amount)
      bin.current.style.scale = String(0.6 + amount * 0.4)
      bin.current.toggleAttribute('data-ready', amount >= 1)
    }
    if (s.phase === 'recording') {
      draw(now)
      if (timer.current) timer.current.textContent = clock((now - s.startedAt) / 1000)
    }
  }

  const advance = (dt: number, now: number) => {
    const s = m.current
    let moving = pull(s.flood, s.phase === 'recording' ? 1 : 0, 170, 20, dt)
    if (s.holding) s.pullX = { at: rubber(s.dx), speed: 0 }
    else moving = pull(s.pullX, 0, 320, 18, dt) || moving
    if (s.phase === 'recording') {
      // A new bar every sample, from the microphone or the stand-in voice.
      while (now - s.sampledAt >= SAMPLE_MS) {
        s.sampledAt += SAMPLE_MS
        let value = fakeLevel((s.sampledAt - s.startedAt) / 1000)
        if (s.analyser) {
          s.analyser.getByteTimeDomainData(s.samples)
          value = level(s.samples)
        }
        s.levels.push(value)
      }
      if ((now - s.startedAt) / 1000 >= longest) finish()
      moving = true
    }
    return moving
  }

  const run = () => {
    const s = m.current
    if (calm()) {
      s.flood = { at: s.phase === 'recording' ? 1 : 0, speed: 0 }
      s.pullX = { at: s.holding ? rubber(s.dx) : 0, speed: 0 }
    }
    if (s.raf) return
    s.last = 0
    const tick = (now: number) => {
      const time = s.last ? Math.min(0.05, (now - s.last) / 1000) : 1 / 60
      s.last = now
      let moving = false
      for (let left = time; left > 0; left -= 1 / 240) moving = advance(1 / 240, now)
      paint(now)
      s.raf = moving ? requestAnimationFrame(tick) : 0
    }
    s.raf = requestAnimationFrame(tick)
  }

  /* ── recording ───────────────────────────────────────── */

  const stopMicrophone = () => {
    const s = m.current
    s.stream?.getTracks().forEach((track) => track.stop())
    void s.context?.close()
    Object.assign(s, { stream: null, context: null, analyser: null })
  }

  const setStage = (next: Phase) => {
    m.current.phase = next
    setPhase(next)
  }

  const start = async () => {
    const s = m.current
    if (s.phase === 'recording') return
    const box = root.current?.getBoundingClientRect()
    const button = mic.current?.getBoundingClientRect()
    if (box && button) {
      const x = button.left + button.width / 2 - box.left
      const y = button.top + button.height / 2 - box.top
      s.centre = { x, y, r: Math.hypot(Math.max(x, box.width - x), Math.max(y, box.height - y)) + 4 }
    }
    if (canvas.current) s.ink = getComputedStyle(canvas.current).color
    s.levels = []
    s.audio = null
    s.cancelled = false
    s.startedAt = stamp()
    s.sampledAt = s.startedAt
    setStage('recording')
    setNews('Grabando. Suelta para terminar o desliza a la izquierda para cancelar.')
    run()
    if (!micro) return
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      // The press may have ended while the browser asked for permission.
      if ((s.phase as Phase) !== 'recording') return stream.getTracks().forEach((track) => track.stop())
      const context = new AudioContext()
      const analyser = context.createAnalyser()
      analyser.fftSize = 512
      context.createMediaStreamSource(stream).connect(analyser)
      const recorder = new MediaRecorder(stream)
      s.chunks = []
      recorder.ondataavailable = (event) => s.chunks.push(event.data)
      recorder.onstop = () => {
        if (!s.cancelled) s.audio = new Blob(s.chunks, { type: recorder.mimeType })
      }
      recorder.start()
      Object.assign(s, { stream, context, analyser, recorder })
      // The permission prompt took the press: keep recording until stopped.
      if (!s.holding) setLocked(true)
    } catch {
      s.holding = false
      setLocked(false)
      setStage('denied')
      setNews('Sin permiso para usar el micro')
      run()
    }
  }

  const finish = () => {
    const s = m.current
    if (s.phase !== 'recording') return
    s.holding = false
    if (s.recorder?.state === 'recording') s.recorder.stop()
    stopMicrophone()
    const length = (stamp() - s.startedAt) / 1000
    setSeconds(length)
    setBars(squeeze(s.levels, BARS))
    setLocked(false)
    setStage('note')
    setNews(`Nota de voz de ${clock(length)}`)
    run()
  }

  const cancel = () => {
    const s = m.current
    if (s.phase !== 'recording') return
    s.cancelled = true
    s.holding = false
    if (s.recorder?.state === 'recording') s.recorder.stop()
    stopMicrophone()
    // The waveform crumples into the bin before the field comes back.
    const crumple = calm()
      ? undefined
      : canvas.current?.animate(
          [
            { transform: 'none', opacity: 1 },
            { transform: 'translateX(-30%) scale(0.35, 0.2)', opacity: 0.6, offset: 0.6 },
            { transform: 'translateX(-46%) scale(0, 0)', opacity: 0 },
          ],
          { duration: 420, easing: 'cubic-bezier(0.5, 0, 0.75, 0)' },
        )
    bin.current?.animate([{ rotate: '0deg' }, { rotate: '-14deg' }, { rotate: '8deg' }, { rotate: '0deg' }], {
      duration: 420,
      delay: 300,
    })
    const close = () => {
      setLocked(false)
      setStage('idle')
      run()
    }
    if (crumple) crumple.onfinish = close
    else close()
    setNews('Grabación cancelada')
  }

  /* ── the microphone: press, hold, drag ───────────────── */

  const onDown = (event: PointerEvent<HTMLButtonElement>) => {
    if (m.current.phase === 'recording' || event.button !== 0) return
    const s = m.current
    s.holding = true
    s.dx = 0
    s.startX = event.clientX
    s.downAt = stamp()
    try {
      event.currentTarget.setPointerCapture(event.pointerId)
    } catch {
      /* the pointer may already be gone */
    }
    void start()
  }

  const onMove = (event: PointerEvent<HTMLButtonElement>) => {
    const s = m.current
    if (!s.holding) return
    s.dx = Math.min(0, event.clientX - s.startX)
    run()
  }

  const onUp = () => {
    const s = m.current
    if (!s.holding) return
    s.holding = false
    s.pressed = true
    if (cancelling(rubber(s.dx)) >= 1) return cancel()
    s.pullX = { at: rubber(s.dx), speed: 0 }
    if (stamp() - s.downAt < TAP_MS) {
      setLocked(true)
      setNews('Grabando. Pulsa parar para terminar.')
      run()
    } else finish()
  }

  /* ── the note ────────────────────────────────────────── */

  const play = () => {
    const s = m.current
    if (playing) {
      s.player?.pause()
      setPlaying(false)
      return
    }
    if (s.audio) {
      const player = new Audio(URL.createObjectURL(s.audio))
      s.player = player
      player.onended = () => setPlaying(false)
      void player.play()
    }
    setPlaying(true)
  }

  /** The note goes (shrinks away or flies up), then the empty field comes back. */
  const leave = (to: string, ms: number) => {
    const back = () => {
      setPlaying(false)
      setStage('idle')
    }
    const going = calm()
      ? undefined
      : note.current?.animate(
          [
            { transform: 'none', opacity: 1 },
            { transform: to, opacity: 0 },
          ],
          { duration: ms, easing: 'cubic-bezier(0.5, 0, 0.75, 0)' },
        )
    if (going) going.onfinish = back
    else back()
  }

  const discard = () => {
    m.current.player?.pause()
    leave('scale(0.2, 0.6)', 260)
    setNews('Nota descartada')
  }

  // Sent: the note is gone from the field and rises into the thread as a bubble.
  const send = () => {
    const s = m.current
    s.player?.pause()
    onSend?.({ seconds, audio: s.audio ?? undefined })
    setSent((list) => [...list, { id: ++sentCount.current, seconds, bars: squeeze(bars, BUBBLE_BARS) }].slice(-KEEP))
    setPlaying(false)
    setStage('idle')
    setNews('Nota de voz enviada')
  }

  useLayoutEffect(() => {
    if (!sentCount.current || calm()) return
    const bubble = thread.current?.querySelector<HTMLElement>(`[data-id='${sentCount.current}']`)
    if (!bubble || bubble.dataset.risen) return
    bubble.dataset.risen = ''
    const rise = springPath(1, 0, 190, 17)
    bubble.animate(
      rise.map((p) => ({
        transform: `translateY(${p * 64}px) scale(${1 - p * 0.12})`,
        opacity: Math.min(1, 1.3 - p),
      })),
      { duration: (rise.length / 60) * 1000, easing: 'linear' },
    )
    // the older bubbles make room on the same spring
    for (const old of thread.current?.querySelectorAll<HTMLElement>('[data-id]') ?? []) {
      if (old === bubble) continue
      old.animate(
        rise.map((p) => ({ transform: `translateY(${p * (bubble.offsetHeight + 8)}px)` })),
        { duration: (rise.length / 60) * 1000, easing: 'linear' },
      )
    }
  }, [sent])

  // A denied microphone shakes the field, then lets it be.
  useEffect(() => {
    if (phase !== 'denied') return
    if (!calm())
      root.current?.animate(
        [0, -7, 6, -4, 2, 0].map((x) => ({ transform: `translateX(${x}px)` })),
        { duration: 420 },
      )
    const timer = setTimeout(() => setStage('idle'), 1800)
    return () => clearTimeout(timer)
  }, [phase])

  useEffect(() => {
    const s = m.current
    return () => {
      cancelAnimationFrame(s.raf)
      s.raf = 0
      s.player?.pause()
      stopMicrophone()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- tidy up once, on unmount
  }, [])

  const recording = phase === 'recording'

  return (
    <div className="voice" data-phase={phase} data-locked={locked || undefined}>
      <div className="voice-head">
        <span className="voice-face" aria-hidden="true">
          {contact.charAt(0)}
        </span>
        <span className="voice-who">
          {contact}
          <small>{phase === 'recording' ? 'Grabando nota de voz…' : 'En línea'}</small>
        </span>
      </div>

      <div
        ref={thread}
        className="voice-thread"
        data-full={sent.length >= KEEP || undefined}
        aria-label={`Conversación con ${contact}`}
      >
        <p className="voice-said">{question}</p>
        {sent.map((bubble) => (
          <div key={bubble.id} data-id={bubble.id} className="voice-bubble">
            <button
              type="button"
              className="voice-bubble-play"
              aria-label={heard === bubble.id ? 'Pausar nota' : 'Escuchar nota'}
              onClick={() => setHeard((now) => (now === bubble.id ? null : bubble.id))}
            >
              <svg viewBox="0 0 16 16" aria-hidden="true">
                {heard === bubble.id ? <path d="M5 3.5v9M11 3.5v9" /> : <path d="M5 3.2v9.6L12.6 8Z" />}
              </svg>
            </button>
            <span
              className="voice-bars"
              data-playing={heard === bubble.id || undefined}
              style={{ '--length': `${bubble.seconds}s`, '--count': BUBBLE_BARS } as CSSProperties}
              onAnimationEnd={(event) => event.animationName === 'voice-progress' && setHeard(null)}
            >
              {bubble.bars.map((value, i) => (
                <span key={i} style={{ '--h': value, '--i': i } as CSSProperties} />
              ))}
            </span>
            <span className="voice-length">{clock(bubble.seconds)}</span>
          </div>
        ))}
      </div>

      <div ref={root} className="voice-box">
        {phase === 'note' ? (
          <div ref={note} className="voice-note">
            <button
              type="button"
              className="voice-play"
              aria-label={playing ? 'Pausar nota' : 'Escuchar nota'}
              onClick={play}
            >
              <svg viewBox="0 0 16 16" aria-hidden="true">
                {playing ? <path d="M5 3.5v9M11 3.5v9" /> : <path d="M5 3.2v9.6L12.6 8Z" />}
              </svg>
            </button>
            <span
              className="voice-bars"
              data-playing={playing || undefined}
              style={{ '--length': `${seconds}s`, '--count': BARS } as CSSProperties}
              onAnimationEnd={(event) => event.animationName === 'voice-progress' && setPlaying(false)}
            >
              {bars.map((value, i) => (
                <span key={i} style={{ '--h': value, '--i': i } as CSSProperties} />
              ))}
            </span>
            <span className="voice-length">{clock(seconds)}</span>
            <button type="button" className="voice-discard" aria-label="Descartar nota" onClick={discard}>
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <path d="M4.5 4.5l7 7M11.5 4.5l-7 7" />
              </svg>
            </button>
            <button type="button" className="voice-send" aria-label="Enviar nota de voz" onClick={send}>
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <path d="M8 12.5v-9M4 7l4-4 4 4" />
              </svg>
            </button>
          </div>
        ) : (
          <>
            <input
              className="voice-text"
              value={text}
              placeholder={placeholder}
              aria-label="Mensaje"
              tabIndex={recording ? -1 : 0}
              onChange={(event) => setText(event.target.value)}
            />

            <div ref={flood} className="voice-flood" aria-hidden={!recording} inert={!recording}>
              <span ref={bin} className="voice-bin">
                <svg viewBox="0 0 20 20" aria-hidden="true">
                  <path className="voice-lid" d="M4 6h12M8 6V4.5h4V6" />
                  <path d="M5.5 6l.8 10h7.4l.8-10" />
                </svg>
              </span>
              <div ref={strip} className="voice-strip">
                <span className="voice-dot" />
                <span ref={timer} className="voice-clock">
                  0:00
                </span>
                <canvas ref={canvas} className="voice-wave" />
                {locked ? (
                  <button type="button" className="voice-cancel" aria-label="Cancelar grabación" onClick={cancel}>
                    <svg viewBox="0 0 20 20" aria-hidden="true">
                      <path d="M4 6h12M8 6V4.5h4V6M5.5 6l.8 10h7.4l.8-10" />
                    </svg>
                  </button>
                ) : (
                  <span className="voice-slide">‹ Desliza para cancelar</span>
                )}
              </div>
            </div>

            <button
              ref={mic}
              type="button"
              className="voice-mic"
              aria-label={recording ? 'Terminar grabación' : 'Grabar nota de voz'}
              aria-pressed={recording}
              onPointerDown={locked ? undefined : onDown}
              onPointerMove={onMove}
              onPointerUp={onUp}
              onPointerCancel={onUp}
              onClick={() => {
                const s = m.current
                if (s.pressed) {
                  s.pressed = false
                  return
                }
                // Enter, or a tap once the recording runs on its own: start or stop.
                if (recording) finish()
                else {
                  setLocked(true)
                  void start()
                }
              }}
              onKeyDown={(event) => {
                const s = m.current
                if (event.key === 'Escape') cancel()
                if (event.key !== ' ') return
                // Space works like a finger: hold it to record, tap it to keep recording.
                event.preventDefault()
                if (event.repeat || recording) return
                s.holding = true
                s.dx = 0
                s.downAt = stamp()
                void start()
              }}
              onKeyUp={(event) => {
                if (event.key !== ' ') return
                event.preventDefault()
                onUp()
                m.current.pressed = false
              }}
            >
              <span className="voice-peek" aria-hidden="true">
                <span />
                <span />
                <span />
              </span>
              {recording && locked ? (
                <svg viewBox="0 0 20 20" aria-hidden="true">
                  <rect x="6" y="6" width="8" height="8" rx="2" className="voice-stop" />
                </svg>
              ) : (
                <svg viewBox="0 0 20 20" aria-hidden="true">
                  <rect x="7" y="2.5" width="6" height="10" rx="3" />
                  <path d="M4.5 9.5a5.5 5.5 0 0 0 11 0M10 15v2.5" />
                  <path className="voice-cross" d="M3.5 3.5l13 13" />
                </svg>
              )}
            </button>
          </>
        )}
      </div>
      <p className="voice-hidden" role="status">
        {news}
      </p>
    </div>
  )
}
