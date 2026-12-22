import type { CSSProperties, ReactNode } from "react";
import { yen } from "./festival";
import styles from "./stalls.module.css";

// Each stall is a noren, the split curtain that hangs over a shop's door. The pictures are drawn on a
// 64 unit square in the curtain's text colour, with var(--cloth) for what is cut out of them.
const STALLS: { name: string; price: number; line: string; cloth: string; on: string; picture: ReactNode }[] = [
  {
    name: "Taiyaki",
    price: 300,
    line: "A fish full of red bean, straight off the iron.",
    cloth: "#d92d25",
    on: "#fff3dc",
    picture: (
      <>
        <path d="M4 33C12 17 34 13 47 29L60 18Q56 32 60 47L47 37C34 51 12 49 4 33Z" />
        <circle cx="15" cy="30" r="2.6" fill="var(--cloth)" />
        <path d="M22 24Q27 33 22 42M31 24q5 4 0 9M31 34q5 4 0 8M39 27q4 4 0 7" fill="none" stroke="var(--cloth)" strokeWidth="2.4" strokeLinecap="round" />
      </>
    ),
  },
  {
    name: "Ramune",
    price: 250,
    line: "Pop the marble, then try to get it out.",
    cloth: "#1f4fa3",
    on: "#dff4ff",
    picture: (
      <>
        <path d="M26 4H38V12Q38 16 36 19Q43 24 43 32V55Q43 60 38 60H26Q21 60 21 55V32Q21 24 28 19Q26 16 26 12Z" />
        <circle cx="32" cy="24" r="4.4" fill="var(--cloth)" />
        <path d="M21 37H43V50H21Z" fill="var(--cloth)" opacity=".85" />
        <circle cx="29" cy="45" r="1.8" />
        <circle cx="36" cy="41.5" r="2.4" />
      </>
    ),
  },
  {
    name: "Takoyaki",
    price: 600,
    line: "Six to a boat. The middle is lava, so wait.",
    cloth: "#ffb21f",
    on: "#17163b",
    picture: (
      <>
        <circle cx="17" cy="31" r="10" />
        <circle cx="47" cy="31" r="10" />
        <circle cx="32" cy="27" r="11" stroke="var(--cloth)" strokeWidth="2.4" />
        <path d="M4 41H60L53 55H11Z" stroke="var(--cloth)" strokeWidth="2.4" />
        <path d="M25 25q3-4 6 0t7 0M39 18 50 4" fill="none" stroke="var(--cloth)" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M37 17 48 4" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
      </>
    ),
  },
  {
    name: "Kakigori",
    price: 500,
    line: "Shaved ice under far too much melon syrup.",
    cloth: "#15806f",
    on: "#eafff4",
    picture: (
      <>
        <path d="M11 33Q10 22 19 20Q21 8 32 8Q43 8 45 20Q54 22 53 33Z" />
        <path d="M9 36H55Q53 50 38 52V56H44V60H20V56H26V52Q11 50 9 36Z" />
        <path d="M19 27q4 4 8 0t8 0 8 0" fill="none" stroke="var(--cloth)" strokeWidth="2.6" strokeLinecap="round" />
        <path d="M44 14 56 3" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      </>
    ),
  },
  {
    name: "Candy apple",
    price: 400,
    line: "Glass on the outside. Mind your teeth.",
    cloth: "#ff6f8f",
    on: "#17163b",
    picture: (
      <>
        <path d="M32 16C44 8 56 17 54 30C52 43 42 48 32 45C22 48 12 43 10 30C8 17 20 8 32 16Z" />
        <path d="M32 44V62" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
        <path d="M18 29Q18 21 25 19" fill="none" stroke="var(--cloth)" strokeWidth="3.4" strokeLinecap="round" />
      </>
    ),
  },
  {
    name: "Goldfish scoop",
    price: 300,
    line: "A paper net and one chance. Keep what you catch.",
    cloth: "#4a3a9c",
    on: "#ffe3b0",
    picture: (
      <>
        <circle cx="26" cy="25" r="19" fill="none" stroke="currentColor" strokeWidth="4.5" />
        <path d="M40 39 58 58" stroke="currentColor" strokeWidth="6.5" strokeLinecap="round" />
        <path d="M14 26Q21 17 30 25L37 19Q35 26 37 32L30 28Q21 35 14 26Z" />
        <circle cx="19" cy="25" r="1.6" fill="var(--cloth)" />
      </>
    ),
  },
];

export function Stalls() {
  return (
    <section id="stalls" className={styles.root}>
      <div className={styles.intro}>
        <h2>Come hungry</h2>
        <p>Forty stalls line the bank from five o&apos;clock until midnight. Bring coins, as few of them take cards.</p>
      </div>
      <ul className={styles.row}>
        {STALLS.map((stall, i) => (
          <li key={stall.name} style={{ "--cloth": stall.cloth, "--on": stall.on, "--i": i } as CSSProperties}>
            <div className={styles.cloth}>
              <svg aria-hidden viewBox="0 0 64 64" fill="currentColor">
                {stall.picture}
              </svg>
              <h3>{stall.name}</h3>
              <p>{stall.line}</p>
              <b>{yen(stall.price)}</b>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
