"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { DealWheel } from "../deal-wheel";
import { Burst } from "./burst";
import { CARDS } from "./festival";
import styles from "./opening.module.css";

// The first screen. Cards are dealt on bare paper, the wheel lifts while the evening comes up around it,
// and the whole scene closes down to a frame as the page's own words come in.
export function Opening({
  header,
  children,
  onPick,
}: {
  header: ReactNode;
  children: ReactNode;
  onPick: (night: number) => void;
}) {
  const rootRef = useRef<HTMLElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const countRef = useRef<HTMLSpanElement>(null);
  const [lifted, setLifted] = useState(false);
  const [open, setOpen] = useState(false);
  const [skip, setSkip] = useState(false);

  // The frame is an empty box in the layout. The scene covers the whole screen and is cut down to it.
  useEffect(() => {
    const root = rootRef.current!;
    const frame = frameRef.current!;
    const measure = () => {
      const { offsetTop: top, offsetLeft: left, offsetWidth: width, offsetHeight: height } = frame;
      for (const [name, value] of Object.entries({
        top,
        left,
        height,
        right: root.clientWidth - left - width,
        bottom: root.clientHeight - top - height,
      }))
        root.style.setProperty(`--${name}`, `${value}px`);
    };
    const resize = new ResizeObserver(measure);
    resize.observe(root);
    resize.observe(frame);
    return () => resize.disconnect();
  }, []);

  // The words come in a second into the lift.
  useEffect(() => {
    if (!lifted) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = setTimeout(() => setOpen(true), skip || still ? 0 : 1000);
    return () => clearTimeout(timer);
  }, [lifted, skip]);

  useEffect(() => {
    if (open) return;
    const key = (e: KeyboardEvent) => (e.key === "Escape" || e.key === "Tab") && setSkip(true);
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [open]);

  return (
    <section
      ref={rootRef}
      id="top"
      data-lifted={lifted || undefined}
      data-open={open || undefined}
      data-skip={skip || undefined}
      className={styles.root}
    >
      {header}
      <div className={styles.scene}>
        {/* eslint-disable @next/next/no-img-element -- painted scenery, sized by the scene */}
        <img src="/demo/hanabi/back.webp" alt="" className={styles.evening} />
        <div className={styles.wheel}>
          <DealWheel
            cards={CARDS}
            label="What you will see"
            back={
              <span className={styles.back}>
                <Burst />
              </span>
            }
            skip={skip}
            onDeal={(progress) => {
              countRef.current!.textContent = String(Math.round(progress * 100));
            }}
            onLift={() => setLifted(true)}
            onPick={(i) => onPick(CARDS[i].night)}
          />
        </div>
        <div className={styles.shore}>
          <img src="/demo/hanabi/left.webp" alt="" className={styles.left} />
          <img src="/demo/hanabi/right.webp" alt="" className={styles.right} />
          <img src="/demo/hanabi/crowd.webp" alt="" className={styles.crowd} />
        </div>
        {/* eslint-enable @next/next/no-img-element */}
      </div>

      <div ref={frameRef} className={styles.frame} />
      <div className={styles.words}>{children}</div>

      <p aria-hidden className={styles.count}>
        <span ref={countRef}>0</span>
        <small>%</small>
      </p>
      {!open && (
        <button type="button" className={styles.skip} onClick={() => setSkip(true)}>
          Skip intro
        </button>
      )}
    </section>
  );
}
