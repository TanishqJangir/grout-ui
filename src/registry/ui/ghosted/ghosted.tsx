'use client'

import '@fontsource/dela-gothic-one/latin-400.css'
import '@fontsource/zen-maru-gothic/latin-700.css'
import { useEffect, useRef, useState } from 'react'
import { createLullaby } from './lullaby'
import { createMeadow } from './meadow'
import styles from './ghosted.module.css'

export function Ghosted({
  homeHref = '/',
  message = 'This page ghosted you.',
  homeLabel = 'Back home',
}: {
  homeHref?: string
  message?: string
  homeLabel?: string
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const meadow = useRef<ReturnType<typeof createMeadow> | null>(null)
  const lullaby = useRef<ReturnType<typeof createLullaby> | null>(null)
  const [moving, setMoving] = useState(true)
  const [playing, setPlaying] = useState(false)

  useEffect(() => {
    meadow.current = createMeadow(canvasRef.current!)
    lullaby.current = createLullaby()
    setMoving(meadow.current.moving)
    return () => {
      meadow.current?.destroy()
      lullaby.current?.destroy()
    }
  }, [])

  return (
    <section className={styles.night} aria-labelledby="ghosted-title">
      <canvas ref={canvasRef} aria-hidden="true" className={styles.scene} />
      <div className={styles.copy}>
        <h1 id="ghosted-title" aria-label="404, page not found" className={styles.title}>
          404
        </h1>
        <p className={styles.message}>{message}</p>
        <a href={homeHref} className={styles.home}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M20 12H4m7-7-7 7 7 7" />
          </svg>
          {homeLabel}
        </a>
      </div>
      <div role="group" aria-label="Scene controls" className={styles.controls}>
        <button
          type="button"
          aria-label="Lullaby"
          title="Lullaby"
          aria-pressed={playing}
          onClick={() => {
            lullaby.current?.play(!playing)
            setPlaying(!playing)
          }}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M9 18V6l11-2.5V15M9 9.6l11-2.5" />
            <ellipse cx="6.3" cy="18" rx="2.7" ry="2.1" fill="currentColor" />
            <ellipse cx="17.3" cy="15.1" rx="2.7" ry="2.1" fill="currentColor" />
          </svg>
        </button>
        <button
          type="button"
          aria-label={moving ? 'Pause animation' : 'Play animation'}
          title={moving ? 'Pause animation' : 'Play animation'}
          onClick={() => {
            meadow.current?.move(!moving)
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
