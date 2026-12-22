const RINGS = [
  { count: 8, from: 9, to: 17, dot: 0 },
  { count: 16, from: 22, to: 33, dot: 1.7 },
  { count: 16, from: 0, to: 43, dot: 2.6 },
];

// A firework, seen head on. Used as the logo and on the back of the cards.
export function Burst({ className }: { className?: string }) {
  return (
    <svg viewBox="-50 -50 100 100" aria-hidden className={className} fill="currentColor" stroke="currentColor">
      <circle r="4" stroke="none" />
      {RINGS.map(({ count, from, to, dot }, ring) =>
        Array.from({ length: count }, (_, i) => (
          <g key={`${ring}-${i}`} transform={`rotate(${((i + (ring === 2 ? 0.5 : 0)) * 360) / count})`}>
            {from > 0 && <path d={`M0 ${-from}V${-to}`} strokeWidth="2.6" strokeLinecap="round" />}
            {dot > 0 && <circle cy={-to - (from ? 5 : 0)} r={dot} stroke="none" />}
          </g>
        )),
      )}
    </svg>
  );
}
