"use client";

import { useRef, useState } from "react";
import "@fontsource/reggae-one/latin-400.css";
import "@fontsource/zen-maru-gothic/latin-500.css";
import "@fontsource/zen-maru-gothic/latin-700.css";
import { Burst } from "./burst";
import { Fireworks } from "./fireworks";
import { Opening } from "./opening";
import { Programme } from "./programme";
import { Stalls } from "./stalls";
import { Tickets } from "./tickets";
import styles from "./hanabi.module.css";

const LINKS = [
  ["Programme", "#programme"],
  ["Stalls", "#stalls"],
  ["Tickets", "#tickets"],
];

export function Hanabi() {
  const pageRef = useRef<HTMLDivElement>(null);
  const [night, setNight] = useState(0);
  const [nights, setNights] = useState([0, 4]);

  const nav = LINKS.map(([name, href]) => (
    <a key={href} href={href}>
      {name}
    </a>
  ));

  return (
    <div ref={pageRef} className={styles.page}>
      <Opening
        onPick={(picked) => {
          setNight(picked);
          pageRef.current!.querySelector("#programme")!.scrollIntoView({
            behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
          });
        }}
        header={
          <header className={styles.header}>
            <a href="#top" className={styles.logo}>
              <Burst />
              Hanabi
            </a>
            <nav aria-label="Main">{nav}</nav>
          </header>
        }
      >
        <div className={styles.pitch}>
          <h1>Five nights of summer by the river</h1>
          <div>
            <p>
              A Japanese summer festival of lanterns, taiko, street food and fireworks. <b>5 to 9 August 2027, Kawabe Park.</b>
            </p>
            <a href="#tickets" className={styles.button}>
              Get tickets
            </a>
          </div>
        </div>
      </Opening>

      <Programme night={night} onNight={setNight} />
      <Stalls />
      <Tickets nights={nights} onNights={setNights} />

      <section className={styles.finale}>
        {/* eslint-disable @next/next/no-img-element -- painted scenery, sized by the section */}
        <img src="/demo/hanabi/night.webp" alt="" loading="lazy" className={styles.river} />
        <Fireworks className={styles.sky} />
        <img src="/demo/hanabi/crowd.webp" alt="" loading="lazy" className={styles.crowd} />
        {/* eslint-enable @next/next/no-img-element */}
        <div className={styles.goodnight}>
          <h2>Stay for the fireworks</h2>
          <p>Monday at nine, over the bridge. Press the sky to set one off now.</p>
        </div>
      </section>

      <footer className={styles.footer}>
        <a href="#top" className={styles.logo}>
          <Burst />
          Hanabi
        </a>
        <p>Kawabe Park, five minutes from Kawabe Station. The last train is at 00:20.</p>
        <nav aria-label="Footer">{nav}</nav>
      </footer>
    </div>
  );
}
