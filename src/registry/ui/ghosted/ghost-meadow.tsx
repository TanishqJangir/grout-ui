'use client'

import { useEffect, useRef, type ReactNode } from 'react'
import { createMeadow } from './meadow'

// The night meadow of the Ghosted page on its own. Anything inside it sits on top.
export function GhostMeadow({ className = 'h-96', children }: { className?: string; children?: ReactNode }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => createMeadow(canvasRef.current!).destroy, [])

  return (
    <div className={`relative isolate w-full overflow-hidden bg-[#23235f] ${className}`}>
      <canvas
        ref={canvasRef}
        role="img"
        aria-label="A little ghost with a lantern floating over a meadow at night, with two smaller ones behind it"
        className="absolute inset-0 -z-10 size-full"
      />
      {children}
    </div>
  )
}
