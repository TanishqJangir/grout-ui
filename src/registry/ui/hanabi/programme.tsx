"use client";

import { useRef, type CSSProperties, type KeyboardEvent } from "react";
import { NIGHTS, PHOTOS } from "./festival";
import styles from "./programme.module.css";

// Five lanterns on a rope, one for each night. The lit one is on the programme.
export function Programme({ night, onNight }: { night: number; onNight: (night: number) => void }) {
  const listRef = useRef<HTMLDivElement>(null);
  const { title, line, events, day, date } = NIGHTS[night];

  function onKeyDown(e: KeyboardEvent) {
    const by = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!by) return;
    e.preventDefault();
    const next = (night + by + NIGHTS.length) % NIGHTS.length;
    onNight(next);
    listRef.current!.querySelectorAll("button")[next].focus();
  }

  return (
    <section
      id="programme"
      className={styles.root}
      style={{ "--colour": NIGHTS[night].colour, "--on": NIGHTS[night].on } as CSSProperties}
    >
      <h2 className={styles.heading}>Pick a lantern, see the night</h2>

      <div ref={listRef} role="tablist" aria-label="Nights" className={styles.rope} onKeyDown={onKeyDown}>
        <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none">
          <path d="M0 0Q50 200 100 0" />
        </svg>
        {NIGHTS.map((item, i) => {
          const along = (i + 0.5) / NIGHTS.length;
          return (
            <button
              key={item.date}
              id={`night-${i}`}
              type="button"
              role="tab"
              aria-selected={i === night}
              aria-controls="night"
              tabIndex={i === night ? 0 : -1}
              onClick={() => onNight(i)}
              className={styles.lantern}
              style={{ "--drop": 4 * along * (1 - along), "--glow": item.colour, "--i": i } as CSSProperties}
            >
              <span>
                <b>{item.day}</b>
                <small>{item.date}</small>
              </span>
            </button>
          );
        })}
      </div>

      {/* Keyed, so every night deals its own photos. */}
      <div key={night} id="night" role="tabpanel" aria-labelledby={`night-${night}`} className={styles.night}>
        <div className={styles.text}>
          <h3>{title}</h3>
          <p>{line}</p>
          <ol>
            {events.map((event) => (
              <li key={event.time}>
                <time>{event.time}</time>
                <b>{event.name}</b>
                <span>{event.note}</span>
              </li>
            ))}
          </ol>
        </div>
        <div className={styles.photos}>
          {PHOTOS[night].map((image, i) => (
            // eslint-disable-next-line @next/next/no-img-element -- already loaded by the wheel
            <img key={image} src={image} alt="" width={396} height={704} style={{ "--i": i } as CSSProperties} />
          ))}
          <p className={styles.sr}>{`Photos of ${day} ${date}`}</p>
        </div>
      </div>
    </section>
  );
}
