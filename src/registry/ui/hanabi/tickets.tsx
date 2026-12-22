"use client";

import { useState, type CSSProperties } from "react";
import { Burst } from "./burst";
import { NIGHTS, PHOTOS, PRICE, yen } from "./festival";
import styles from "./tickets.module.css";

const MOST = 8;

// A ticket that is printed while you choose, and a stub to tear off when it is right.
export function Tickets({ nights, onNights }: { nights: number[]; onNights: (nights: number[]) => void }) {
  const [people, setPeople] = useState(2);
  const [torn, setTorn] = useState(false);
  const every = nights.length === NIGHTS.length;
  const total = people * (every ? PRICE.all : nights.length * PRICE.night);

  const toggle = (night: number) =>
    onNights(nights.includes(night) ? nights.filter((n) => n !== night) : [...nights, night].sort());

  return (
    <section id="tickets" className={styles.root}>
      <div className={styles.form}>
        <h2>Print your ticket</h2>
        <p className={styles.lead}>
          {yen(PRICE.night)} a night, or all five for {yen(PRICE.all)}. Under tens walk in free.
        </p>

        <fieldset disabled={torn}>
          <legend>Nights</legend>
          <div className={styles.nights}>
            {NIGHTS.map((night, i) => (
              <label key={night.date} style={{ "--colour": night.colour } as CSSProperties}>
                <input type="checkbox" checked={nights.includes(i)} onChange={() => toggle(i)} />
                <span>
                  <b>{night.day}</b>
                  {night.date}
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset disabled={torn}>
          <legend>People</legend>
          <div className={styles.people}>
            <button type="button" aria-label="One fewer" disabled={people === 1} onClick={() => setPeople(people - 1)}>
              &minus;
            </button>
            <output aria-live="polite">{people}</output>
            <button type="button" aria-label="One more" disabled={people === MOST} onClick={() => setPeople(people + 1)}>
              +
            </button>
          </div>
        </fieldset>

        {/* shortcut: nothing is booked or paid here, connect your checkout before using it for real */}
        <button type="button" className={styles.buy} disabled={!nights.length} onClick={() => setTorn(!torn)}>
          {torn ? "Print another" : nights.length ? "Tear off the stub" : "Pick a night first"}
        </button>
        <p role="status" className={styles.status}>
          {torn && `See you ${NIGHTS[nights[0]].day} ${NIGHTS[nights[0]].date}. Gates open at five.`}
        </p>
      </div>

      <div className={styles.ticket} data-torn={torn || undefined}>
        <div className={styles.main}>
          <div className={styles.strips}>
            {(nights.length ? nights : [0]).map((night) => (
              // eslint-disable-next-line @next/next/no-img-element -- already loaded by the wheel
              <img key={night} src={PHOTOS[night][3]} alt="" data-blank={!nights.length || undefined} />
            ))}
          </div>
          <div className={styles.print}>
            <p className={styles.name}>
              <Burst />
              Hanabi
            </p>
            <dl>
              <div>
                <dt>{nights.length === 1 ? "Night" : "Nights"}</dt>
                <dd>
                  {every ? "All five" : nights.length ? nights.map((night) => NIGHTS[night].day).join(", ") : "None yet"}
                </dd>
              </div>
              <div>
                <dt>Where</dt>
                <dd>Kawabe Park</dd>
              </div>
            </dl>
          </div>
        </div>
        <div className={styles.stub}>
          <p>
            Admit
            <b>{people}</b>
          </p>
          <strong>{yen(total)}</strong>
        </div>
      </div>
    </section>
  );
}
