"use client";

import { useSyncExternalStore, type CSSProperties } from "react";
import Image from "next/image";
import { PictureButton, TodayButton } from "./preview";
import { WEEK, todayIndex } from "./week";
import styles from "./rainbow.module.css";

const never = () => () => {};

// The week as a rainbow of seven cards. Today's card stands out from the rest.
export function Rainbow({ buttonClass }: { buttonClass: string }) {
  // The page is built ahead of time, so only the browser knows what day it is.
  const today = useSyncExternalStore(never, todayIndex, () => -1);

  return (
    <div className={styles.rainbow}>
      <div className={styles.arc}>
        {WEEK.map(({ id, pictures: [picture] }, i) => (
          <PictureButton
            key={id}
            picture={picture}
            className={styles.card}
            style={{ "--i": i - 3, "--out": i === today ? 1 : 0 } as CSSProperties}
          >
            <Image src={picture.src} alt="" fill sizes="(min-width: 768px) 14rem, 24vw" className="object-cover" />
          </PictureButton>
        ))}
      </div>
      <div className={styles.words}>
        <h2>{today < 0 ? "Start with today" : `Today is ${WEEK[today].name}`}</h2>
        <TodayButton className={buttonClass} />
      </div>
    </div>
  );
}
