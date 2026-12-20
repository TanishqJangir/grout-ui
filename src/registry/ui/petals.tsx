import type { CSSProperties } from "react";

// Petals that tumble down on the wind, small ones far away and big ones close by.
// It has no background and lets the mouse through. It fills the nearest positioned box.
export function Petals({
  colors = ["#ef3b2d", "#ffc81a"],
  count = 20,
  speed = 0.5,
  size = 10,
  className = "",
}: {
  colors?: string[];
  count?: number;
  speed?: number;
  size?: number;
  className?: string;
}) {
  return (
    <div aria-hidden className={`petals ${className}`}>
      <style>{CSS}</style>
      {Array.from({ length: count }, (_, i) => {
        // Multiples of these two spread evenly without showing a pattern, and come out
        // the same on the server and in the browser.
        const across = (i * 0.7549) % 1;
        const down = (i * 0.5698) % 1;
        const near = ((i * 7) % 10) / 9;
        const fall = (20 - near * 9) / speed;
        const tumble = (5 + (i % 5) * 1.3) / speed;
        return (
          <span
            key={i}
            className="petals-fall"
            style={
              {
                "--x": across,
                "--y": down,
                "--size": `${size * (0.37 + near * 0.63)}px`,
                "--color": colors[i % colors.length],
                animationDuration: `${fall}s`,
                // Negative, so the air is already full on the first frame.
                animationDelay: `${-down * fall}s`,
              } as CSSProperties
            }
          >
            <span style={{ animationDuration: `${tumble}s`, animationDelay: `${-across * tumble}s` }} />
          </span>
        );
      })}
    </div>
  );
}

const CSS = `
.petals {
  position: absolute;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
  container-type: size;
}
.petals-fall {
  position: absolute;
  top: 0;
  /* Starts up to a quarter outside on the left, as the wind blows to the right. */
  left: calc(var(--x) * 125% - 25%);
  animation: petals-fall linear infinite;
}
.petals-fall > span {
  display: block;
  width: var(--size);
  aspect-ratio: 3 / 2;
  border-radius: 80% 0;
  background: linear-gradient(135deg, color-mix(in oklab, var(--color), white 30%), var(--color) 60%);
  animation: petals-tumble linear infinite;
}
@keyframes petals-fall {
  from {
    transform: translate(0, calc(var(--size) * -1.5));
  }
  25% {
    transform: translate(10cqw, 25cqh);
  }
  50% {
    transform: translate(8cqw, 50cqh);
  }
  75% {
    transform: translate(20cqw, 75cqh);
  }
  to {
    transform: translate(24cqw, calc(100cqh + var(--size)));
  }
}
/* Never quite edge-on, where a petal would thin out to a line. */
@keyframes petals-tumble {
  from {
    transform: rotate(0deg) rotateX(60deg);
  }
  25% {
    transform: rotate(80deg) rotateY(50deg);
  }
  50% {
    transform: rotate(190deg) rotateX(-55deg);
  }
  75% {
    transform: rotate(260deg) rotateY(-60deg);
  }
  to {
    transform: rotate(360deg) rotateX(60deg);
  }
}
/* They hang still in the air. */
@media (prefers-reduced-motion: reduce) {
  .petals * {
    animation: none !important;
  }
  .petals-fall {
    top: calc(var(--y) * 100%);
    left: calc(var(--x) * 100%);
    rotate: calc(var(--x) * 360deg);
  }
}
`;
