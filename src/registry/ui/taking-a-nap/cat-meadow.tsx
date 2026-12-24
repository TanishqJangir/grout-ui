'use client'

// The meadow of Taking a Nap by Palak Sharma (https://palakonweb.in), on its own.
import { useEffect, useRef, type ReactNode } from 'react'
import { createMeadow } from './meadow'

// Anything inside it sits on top.
export function CatMeadow({ className = 'h-96', children }: { className?: string; children?: ReactNode }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current!
    const scene = createMeadow(canvas)
    // Rests while off screen. With reduced motion it never starts.
    const sight = new IntersectionObserver(([entry]) => scene.set('motion', entry.isIntersecting))
    if (scene.moving()) sight.observe(canvas)
    return () => {
      sight.disconnect()
      scene.destroy()
    }
  }, [])

  return (
    <div className={`relative isolate w-full overflow-hidden bg-[#355d31] ${className}`}>
      <canvas
        ref={canvasRef}
        role="img"
        aria-label="A calico cat fast asleep on a sunny meadow"
        className="absolute inset-0 -z-10 size-full"
      />
      {children}
    </div>
  )
}
