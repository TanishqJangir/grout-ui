"use client";

import { createContext, useContext, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { flushSync } from "react-dom";
import Image from "next/image";
import { ChevronLeft, ChevronRight, Download, X } from "lucide-react";
import { Phone } from "./phone";
import { PICTURES, WEEK, todayIndex, type Picture } from "./week";
import styles from "./preview.module.css";

type Open = (src: string, from?: HTMLElement) => void;

const PreviewContext = createContext<Open>(() => {});

// Runs a change as a view transition where the browser has them, and plainly where it doesn't.
async function morph(change: () => void) {
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (still || !document.startViewTransition) change();
  else await document.startViewTransition(change).finished;
}

// Holds the one dialog that shows a picture as a lock screen. The picture grows out of the card that opened it.
export function PreviewProvider({ children }: { children: ReactNode }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const fromRef = useRef<HTMLElement>(undefined);
  const [index, setIndex] = useState(0);
  const { src, title, darkClock, day } = PICTURES[index];

  const open: Open = async (next, from) => {
    // Wait for the full picture, so the morph doesn't land on an empty screen. Half a second at most.
    const image = new window.Image();
    image.src = next;
    await Promise.race([image.decode().catch(() => {}), new Promise((done) => setTimeout(done, 500))]);
    if (dialogRef.current?.open) return;

    fromRef.current = from;
    if (from) from.style.viewTransitionName = "picture";
    await morph(() => {
      if (from) from.style.viewTransitionName = "";
      flushSync(() => setIndex(PICTURES.findIndex((picture) => picture.src === next)));
      dialogRef.current?.showModal();
    });
  };

  const close = async () => {
    const from = fromRef.current;
    await morph(() => {
      dialogRef.current?.close();
      if (from) from.style.viewTransitionName = "picture";
    });
    if (from) from.style.viewTransitionName = "";
  };

  const step = (by: number) => {
    // This is no longer the picture on the card that opened the dialog, so closing won't morph back to it.
    fromRef.current = undefined;
    setIndex((index + by + PICTURES.length) % PICTURES.length);
  };

  return (
    <PreviewContext value={open}>
      {children}
      <dialog
        ref={dialogRef}
        aria-labelledby="preview-title"
        className={styles.dialog}
        style={{ "--color": day.color, "--ink": day.ink } as CSSProperties}
        onCancel={(e) => {
          e.preventDefault();
          close();
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") step(-1);
          if (e.key === "ArrowRight") step(1);
        }}
      >
        <div className={styles.layout}>
          <span aria-hidden lang="ja" className={styles.kanji}>
            {day.kanji}
          </span>
          <Phone label={day.name} darkClock={darkClock} className={styles.phone}>
            {/* The file itself, which open() has already loaded. */}
            <Image key={src} src={src} alt="" fill unoptimized className={styles.picture} />
          </Phone>
          <div className={styles.about}>
            <div aria-live="polite">
              <h2 id="preview-title">{title}</h2>
              <p>
                {day.name}. {day.sign}.
              </p>
            </div>
            <a href={src} download className={styles.save}>
              <Download aria-hidden size={20} />
              Save wallpaper
            </a>
            <div className={styles.steps}>
              <button type="button" aria-label="Previous wallpaper" onClick={() => step(-1)}>
                <ChevronLeft aria-hidden />
              </button>
              <button type="button" aria-label="Next wallpaper" onClick={() => step(1)}>
                <ChevronRight aria-hidden />
              </button>
            </div>
          </div>
          <button type="button" aria-label="Close" className={styles.close} onClick={close}>
            <X aria-hidden />
          </button>
        </div>
      </dialog>
    </PreviewContext>
  );
}

// Any picture that opens the preview.
export function PictureButton({
  picture,
  className,
  style,
  children,
}: {
  picture: Picture;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}) {
  const open = useContext(PreviewContext);
  return (
    <button
      type="button"
      aria-label={`Preview ${picture.title}`}
      className={className}
      style={style}
      onClick={(e) => open(picture.src, e.currentTarget)}
    >
      {children}
    </button>
  );
}

export function TodayButton({ className }: { className?: string }) {
  const open = useContext(PreviewContext);
  return (
    <button type="button" className={className} onClick={() => open(WEEK[todayIndex()].pictures[0].src)}>
      Get today&apos;s wallpaper
    </button>
  );
}
