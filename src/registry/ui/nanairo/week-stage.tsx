"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import Image from "next/image";
import { Phone } from "./phone";
import { PictureButton } from "./preview";
import { WEEK } from "./week";
import styles from "./week-stage.module.css";

// The week, pinned while it scrolls. Each day floods out from behind the phone, and the phone changes with it.
export function WeekStage() {
  const sectionRef = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const marks = [...sectionRef.current!.querySelectorAll("[data-mark]")];
    // The day is the last mark above the middle of the window. The box reaches far up, so that
    // a jump right past the week still counts as passing every mark.
    const observer = new IntersectionObserver(
      () => {
        const passed = marks.filter((mark) => mark.getBoundingClientRect().top < window.innerHeight / 2);
        setActive(Math.max(0, passed.length - 1));
      },
      { rootMargin: "999999px 0px -50%" },
    );
    marks.forEach((mark) => observer.observe(mark));
    return () => observer.disconnect();
  }, []);

  const current = WEEK[active];

  return (
    <section
      ref={sectionRef}
      id="week"
      className={styles.week}
      style={{ "--active": active, "--ink": current.ink, "--color": current.color } as CSSProperties}
    >
      <h2 className="sr-only">The week</h2>
      {WEEK.map((day, i) => (
        <div key={day.id} id={day.id} data-mark className={styles.mark} style={{ "--i": i } as CSSProperties} />
      ))}
      <div className={styles.stage}>
        {WEEK.map((day, i) => (
          <article
            key={day.id}
            inert={i !== active}
            data-shown={i <= active || undefined}
            data-active={i === active || undefined}
            className={styles.day}
            style={{ "--color": day.color, "--ink": day.ink } as CSSProperties}
          >
            <div className={styles.words}>
              <h3>{day.name}</h3>
              <p className={styles.sign}>{day.sign}</p>
              <p>{day.text}</p>
            </div>
            <div className={styles.side}>
              <span aria-hidden lang="ja" className={styles.kanji}>
                {day.kanji}
              </span>
              <div className={styles.thumbs}>
                {day.pictures.map((picture) => (
                  <PictureButton key={picture.src} picture={picture} className={styles.thumb}>
                    <Image src={picture.src} alt="" fill loading="eager" sizes="6rem" className="object-cover" />
                  </PictureButton>
                ))}
              </div>
            </div>
          </article>
        ))}

        <div className={styles.holder}>
          <Phone label={current.name} darkClock={current.pictures[0].darkClock} className={styles.phone}>
            <span className={styles.reel}>
              {/* Eager: lazy pictures would only start loading as their day slides in. */}
              {WEEK.map(({ id, pictures: [picture] }) => (
                <span key={id} className={styles.frame}>
                  <Image src={picture.src} alt="" fill loading="eager" sizes="24rem" className="object-cover" />
                </span>
              ))}
            </span>
          </Phone>
        </div>

        <nav aria-label="Days of the week" className={styles.rail}>
          {WEEK.map((day, i) => (
            <a key={day.id} href={`#${day.id}`} aria-label={day.name} aria-current={i === active || undefined}>
              <span lang="ja">{day.kanji}</span>
            </a>
          ))}
        </nav>
      </div>
    </section>
  );
}
