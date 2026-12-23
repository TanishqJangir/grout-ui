'use client'

import '@fontsource/instrument-serif/latin-400.css'
import { useEffect, useRef, useState } from 'react'
import { createNight } from './night'
import { createNightSound } from './night-sound'
import styles from './moonlit-nap.module.css'

export function MoonlitNap({
  homeHref = '/',
  message = 'Whatever was here has gone to sleep.',
  homeLabel = 'Take me home',
}: {
  homeHref?: string
  message?: string
  homeLabel?: string
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const night = useRef<ReturnType<typeof createNight> | null>(null)
  const sound = useRef<ReturnType<typeof createNightSound> | null>(null)
  const [moving, setMoving] = useState(true)
  const [playing, setPlaying] = useState(false)

  useEffect(() => {
    night.current = createNight(canvasRef.current!)
    sound.current = createNightSound()
    setMoving(night.current.moving)
    setPlaying(false)
    return () => {
      night.current?.destroy()
      sound.current?.destroy()
    }
  }, [])

  return (
    <section className={styles.night} aria-labelledby="moonlit-nap-title">
      <canvas ref={canvasRef} aria-hidden="true" className={styles.scene} />
      <div className={styles.copy}>
        <h1 id="moonlit-nap-title" aria-label="404, page not found" className={styles.title}>
          <span aria-hidden="true">4</span>
          <Moon />
          <span aria-hidden="true">4</span>
        </h1>
        <p className={styles.message}>{message}</p>
        <a href={homeHref} className={styles.home}>
          {homeLabel}
        </a>
      </div>
      <div role="group" aria-label="Scene controls" className={styles.controls}>
        <button
          type="button"
          aria-label="Night sounds"
          title="Night sounds"
          aria-pressed={playing}
          onClick={() => {
            sound.current?.play(!playing)
            setPlaying(!playing)
          }}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5Z" />
            {playing ? (
              <path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11" />
            ) : (
              <path d="m16 9.5 5 5m0-5-5 5" />
            )}
          </svg>
        </button>
        <button
          type="button"
          aria-label={moving ? 'Pause animation' : 'Play animation'}
          title={moving ? 'Pause animation' : 'Play animation'}
          onClick={() => {
            night.current?.move(!moving)
            setMoving(!moving)
          }}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d={moving ? 'M9 6v12M15 6v12' : 'M8 5.5v13l10.5-6.5Z'} />
          </svg>
        </button>
      </div>
    </section>
  )
}

function Moon() {
  return (
    <svg viewBox="0 0 200 200" aria-hidden="true" className={styles.moon}>
      <defs>
        <radialGradient id="moonlit-nap-face" cx="0.38" cy="0.34" r="0.72">
          <stop offset="0" stopColor="#fffbea" />
          <stop offset="0.55" stopColor="#f7e6bd" />
          <stop offset="1" stopColor="#cfae8c" />
        </radialGradient>
        <clipPath id="moonlit-nap-edge">
          <circle cx="100" cy="100" r="100" />
        </clipPath>
      </defs>
      <g clipPath="url(#moonlit-nap-edge)">
        <rect width="200" height="200" fill="url(#moonlit-nap-face)" />
        <g fill="#c9a987" opacity="0.38">
          <path d="M52 58c14-16 38-14 44 2s-8 22-4 34-14 24-30 16-26-34-10-52Z" />
          <path d="M116 44c10-8 28-4 32 8s-6 20-16 18-26-16-16-26Z" />
          <path d="M112 112c14-8 40-6 46 10s-12 34-30 32-32-32-16-42Z" />
          <path d="M66 142c8-4 20 0 20 9s-10 14-19 10-9-15-1-19Z" />
        </g>
        {[
          [150, 88, 9],
          [98, 168, 11],
          [36, 112, 7],
          [104, 28, 6],
          [174, 124, 6],
          [84, 128, 5],
        ].map(([x, y, r]) => (
          <g key={x}>
            <circle cx={x} cy={y} r={r} fill="#b99676" opacity="0.4" />
            <circle cx={x + r * 0.2} cy={y + r * 0.22} r={r * 0.8} fill="#fdf0cf" opacity="0.7" />
          </g>
        ))}
      </g>
    </svg>
  )
}
