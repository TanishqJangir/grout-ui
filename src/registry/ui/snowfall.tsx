import type { CSSProperties } from "react";

// One arm of each snow crystal, pointing up from the middle, as lines from x1, y1 to x2, y2.
const ARMS = {
  star: [[0, 0, 0, -11], [0, -4.5, -3, -7.5], [0, -4.5, 3, -7.5], [0, -8, -2, -10], [0, -8, 2, -10]],
  fern: [
    [0, 0, 0, -11], [0, -2.5, -1.7, -4.2], [0, -2.5, 1.7, -4.2], [0, -4.8, -2.8, -7.6], [0, -4.8, 2.8, -7.6],
    [0, -7, -2, -9], [0, -7, 2, -9], [0, -9, -1.2, -10.2], [0, -9, 1.2, -10.2],
  ],
  // The last line joins the next arm, and together they close a hexagon.
  plate: [[0, 0, 0, -11], [0, -8, -2.2, -10.2], [0, -8, 2.2, -10.2], [0, -5.5, 4.763, -2.75]],
};

// The arm turned six times around the middle, as one path.
const crystal = (arm: number[][]) =>
  [0, 1, 2, 3, 4, 5]
    .flatMap((turn) => {
      const cos = Math.cos((turn * Math.PI) / 3);
      const sin = Math.sin((turn * Math.PI) / 3);
      const point = (x: number, y: number) => `${(x * cos - y * sin).toFixed(2)} ${(x * sin + y * cos).toFixed(2)}`;
      return arm.map(([x1, y1, x2, y2]) => `M${point(x1, y1)}L${point(x2, y2)}`);
    })
    .join("");

const CRYSTALS = { star: crystal(ARMS.star), fern: crystal(ARMS.fern), plate: crystal(ARMS.plate) };
const MIXED = Object.values(CRYSTALS);

// Snow crystals that sway and turn as they fall, small faint ones far away and big ones close by.
// It has no background and lets the mouse through. It fills the nearest positioned box.
export function Snowfall({
  design = "mixed",
  color = "#ffffff",
  count = 100,
  speed = 0.45,
  size = 8,
  thickness = 0.5,
  className = "",
}: {
  design?: "mixed" | "star" | "fern" | "plate";
  color?: string;
  count?: number;
  speed?: number;
  size?: number;
  thickness?: number;
  className?: string;
}) {
  return (
    <div aria-hidden className={`snowfall ${className}`} style={{ "--color": color } as CSSProperties}>
      <style>{CSS}</style>
      {Array.from({ length: count }, (_, i) => {
        // Spread evenly across, and scattered by squares and cubes so no rows show.
        // Unlike Math.random, it comes out the same on the server and in the browser.
        const across = (i * 0.8192) % 1;
        const down = ((i * i * 7) % 251) / 251;
        // Squared, so that most flakes are far away.
        const near = (((i * i * i) % 239) / 239) ** 2;
        const fall = (18 - near * 11) / speed;
        const sway = (3 + (i % 5) * 0.7) / speed;
        return (
          <span
            key={i}
            className="snowfall-fall"
            style={
              {
                "--x": across,
                "--y": down,
                "--size": `${(size * (0.3 + near * 0.7)).toFixed(2)}px`,
                opacity: (0.55 + near * 0.4).toFixed(2),
                animationDuration: `${fall.toFixed(2)}s`,
                // Negative, so the air is already full on the first frame.
                animationDelay: `${(-down * fall).toFixed(2)}s`,
              } as CSSProperties
            }
          >
            <svg
              viewBox="-12 -12 24 24"
              // In pixels on the nearest flakes, and thinner on the far ones.
              strokeWidth={(thickness * 24) / size}
              style={{
                animationDuration: `${sway.toFixed(2)}s`,
                animationDelay: `${(-across * sway * 2).toFixed(2)}s`,
              }}
            >
              <path d={design === "mixed" ? MIXED[i % MIXED.length] : CRYSTALS[design]} />
            </svg>
          </span>
        );
      })}
    </div>
  );
}

const CSS = `
.snowfall {
  position: absolute;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
  container-type: size;
}
.snowfall-fall {
  position: absolute;
  top: 0;
  left: calc(var(--x) * 100%);
  animation: snowfall-fall linear infinite;
}
.snowfall-fall > svg {
  display: block;
  width: var(--size);
  height: var(--size);
  overflow: visible;
  fill: none;
  stroke: var(--color);
  stroke-linecap: round;
  animation: snowfall-sway ease-in-out infinite alternate;
}
@keyframes snowfall-fall {
  from {
    transform: translateY(calc(var(--size) * -1));
  }
  to {
    transform: translateY(100cqh);
  }
}
@keyframes snowfall-sway {
  from {
    transform: translateX(calc(var(--size) * -1)) rotate(-60deg);
  }
  to {
    transform: translateX(var(--size)) rotate(60deg);
  }
}
/* It hangs still in the air. */
@media (prefers-reduced-motion: reduce) {
  .snowfall * {
    animation: none !important;
  }
  .snowfall-fall {
    top: calc(var(--y) * 100%);
    rotate: calc(var(--x) * 360deg);
  }
}
`;
