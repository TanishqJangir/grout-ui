"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import styles from "./phone.module.css";

const everySecond = (notify: () => void) => {
  const timer = setInterval(notify, 1000);
  return () => clearInterval(timer);
};
const readTime = () => {
  const now = new Date();
  return `${now.getHours()}:${String(now.getMinutes()).padStart(2, "0")}`;
};

// A phone showing its lock screen, with the visitor's own time on the clock.
export function Phone({
  label,
  darkClock,
  className,
  children,
}: {
  label: string;
  darkClock?: boolean;
  className?: string;
  children: ReactNode;
}) {
  // The server doesn't know the visitor's time, so it leaves the clock blank.
  const time = useSyncExternalStore(everySecond, readTime, () => "\u00a0");

  return (
    <span className={cn(styles.phone, className)}>
      <span className={styles.screen}>
        {children}
        <span aria-hidden className={cn(styles.clock, darkClock && styles.dark)}>
          <span className={styles.day}>{label}</span>
          <span className={styles.time}>{time}</span>
        </span>
      </span>
    </span>
  );
}
