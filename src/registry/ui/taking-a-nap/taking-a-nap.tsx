'use client'

// Taking a Nap by Palak Sharma (https://palakonweb.in).
import { useEffect, useRef, useState } from 'react'
import { createMeadow } from './meadow'
import styles from './taking-a-nap.module.css'

const TOOLS = ['music', 'purr', 'motion'] as const
const LABELS = { music: 'Music', purr: 'Purring', motion: 'Animation' }

export function TakingANap({ homeHref = '/' }: { homeHref?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const meadow = useRef<ReturnType<typeof createMeadow> | null>(null)
  const [on, setOn] = useState({ music: false, purr: false, motion: true })
  const [noAudio, setNoAudio] = useState(false)

  useEffect(() => {
    const scene = createMeadow(canvasRef.current!)
    meadow.current = scene
    setOn({ music: false, purr: false, motion: scene.moving() })
    return () => {
      scene.destroy()
      meadow.current = null
    }
  }, [])

  function toggle(tool: (typeof TOOLS)[number]) {
    const next = !on[tool]
    if (!meadow.current?.set(tool, next)) {
      setNoAudio(true)
      return
    }
    if (tool !== 'motion') setNoAudio(false)
    setOn((now) => ({ ...now, [tool]: next }))
  }

  return (
    <div className={styles.root}>
      <canvas ref={canvasRef} aria-hidden="true" />
      <section className={styles.copy} aria-label="Page not found">
        <h1 aria-label="404 — Page not found">
          <svg className={styles.number} aria-hidden="true" viewBox="0 0 328 135" fill="currentColor">
            {[0, 220].map((x) => (
              <path
                key={x}
                transform={`translate(${x} 0)`}
                fillRule="evenodd"
                d="M62 10Q65 6 71 6H87Q91 6 91 11V84H103Q106 84 106 88V94Q106 97 103 97H91V110C91 121 103 116 103 123Q103 127 99 127H49Q45 127 45 123C45 117 62 122 62 110V97H7Q2 97 2 92V85Q2 81 6 77ZM62 28 18 84H62Z"
              />
            ))}
            <path
              fillRule="evenodd"
              d="M164 4 C196 4 216 31 216 67 C216 103 196 130 164 130 C132 130 112 103 112 67 C112 31 132 4 164 4 Z M164 13 C147 13 144 39 144 67 C144 98 148 121 164 121 C181 121 184 98 184 67 C184 38 181 13 164 13Z"
            />
            <g transform="translate(164 67) rotate(-17) scale(.89)">
              <path d="M-9 6Q-9 4-5 1Q0-6 5 1Q9 4 9 6C9 13 3 9 0 9S-9 13-9 6" />
              <ellipse cx="-9.6" cy="-3" rx="2.6" ry="3.7" transform="rotate(-23 -9.6 -3)" />
              <ellipse cx="-3.6" cy="-8" rx="2.7" ry="3.9" />
              <ellipse cx="3.6" cy="-8" rx="2.7" ry="3.9" />
              <ellipse cx="9.6" cy="-3" rx="2.6" ry="3.7" transform="rotate(23 9.6 -3)" />
            </g>
          </svg>
        </h1>
        <p>This page is taking a nap.</p>
        <a href={homeHref}>
          <svg
            aria-hidden="true"
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M20 12H4m7-7-7 7 7 7" />
          </svg>
          Back home
        </a>
      </section>
      <div role="group" aria-label="Meadow controls" className={styles.tools}>
        {TOOLS.map((tool) => (
          <button
            key={tool}
            type="button"
            data-tool={tool}
            onClick={() => toggle(tool)}
            aria-label={LABELS[tool]}
            aria-pressed={on[tool]}
            title={LABELS[tool]}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              {tool === 'music' ? (
                <>
                  <path d="M9 18V6l11-2.5V15M9 9.6l11-2.5" />
                  <ellipse cx="6.3" cy="18" rx="2.7" ry="2.1" fill="currentColor" />
                  <ellipse cx="17.3" cy="15.1" rx="2.7" ry="2.1" fill="currentColor" />
                </>
              ) : tool === 'purr' ? (
                <>
                  <path d="M4 10 3 3.7q3.6.6 6 3a12 12 0 0 1 6 0q2.4-2.4 6-3L20 10c4.6 13.5-20.6 13.5-16 0Z" />
                  <path d="m7 12 1 1 1-1m6 0 1 1 1-1m-5 2v.4" />
                </>
              ) : (
                <>
                  <path className={styles.pause} strokeWidth="3" d="M8 6v12M16 6v12" />
                  <path className={styles.play} fill="currentColor" d="M7 5v14l12-7Z" />
                </>
              )}
            </svg>
          </button>
        ))}
      </div>
      {noAudio && <small role="status">Audio is unavailable in this browser.</small>}
    </div>
  )
}
