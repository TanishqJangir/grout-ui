"use client";

import "@fontsource/instrument-sans/latin-500.css";
import "@fontsource/instrument-sans/latin-600.css";
import "@fontsource/shippori-mincho-b1/latin-600.css";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Sky } from "./sky";

export type SkyRoom = {
  title: string;
  text: string;
  image: string;
  // The part of the image to keep in view on narrow screens, as an object-position.
  focus?: string;
};

export type SkyPicture = { title: string; image: string };

// The words. Swap these for your own.
const LINKS = [
  { href: "#rooms", label: "Rooms" },
  { href: "#walls", label: "On the walls" },
  { href: "#visit", label: "Visit" },
];

// A number stands for a small picture from the walls.
const STATEMENT: (string | number)[] = [
  "Most skies you only look at. This one you walk into:", 0, "four rooms,", 1,
  "four kinds of weather, and", 2, "new faces on the walls every week.",
];

const TICKET = [
  { term: "Opens", detail: "Sunrise" },
  { term: "Closes", detail: "Last star" },
  { term: "Floor", detail: "Cloud level" },
  { term: "Price", detail: "$18" },
];

// A landing page for an art gallery above the clouds. Its name stands in the Sky scene with the
// ring in front of it. Below are full-screen rooms, a wall of pictures and a ticket.
export function SkyLanding({
  portraits,
  rooms,
  walls,
  sky,
  clouds,
  name = "Sora",
  bookHref = "#",
}: {
  portraits: string[];
  rooms: SkyRoom[];
  walls: SkyPicture[];
  sky: string;
  clouds: string;
  name?: string;
  bookHref?: string;
}) {
  const bodyRef = useRef<HTMLDivElement>(null);
  const [covered, setCovered] = useState(false);

  // The scene is fixed behind the page, so rest it once the page covers it.
  useEffect(() => {
    // A line along the top of the window: crossed when the page's solid part reaches it.
    const observer = new IntersectionObserver(
      ([entry]) => setCovered(entry.boundingClientRect.top <= 0),
      { rootMargin: "0px 0px -100%" },
    );
    observer.observe(bodyRef.current!);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      id="top"
      className="sl-root"
      data-covered={covered || undefined}
      style={{ "--count": portraits.length, "--letters": name.length } as CSSProperties}
    >
      <style>{CSS}</style>
      <Sky portraits={portraits} sky={sky} clouds={clouds}>
        <p className="sl-sign">{name}</p>
      </Sky>

      <div className="sl-page">
        <header className="sl-bar sl-enter">
          <a href="#top" className="sl-brand">
            {name}
          </a>
          <nav aria-label="Main">
            {LINKS.map(({ href, label }) => (
              <a key={href} href={href}>
                {label}
              </a>
            ))}
          </nav>
          <a href="#visit" className="sl-button sl-small">
            Book
          </a>
        </header>

        <section className="sl-hero">
          <div className="sl-enter">
            <h1>
              <span className="sl-hidden">{name}: </span>An art gallery above the clouds
            </h1>
            <a href="#rooms" className="sl-button">
              Step inside
            </a>
          </div>
        </section>

        <div ref={bodyRef} className="sl-body">
          {/* eslint-disable-next-line @next/next/no-img-element -- plain img keeps it framework-free */}
          <img src={clouds} alt="" loading="lazy" className="sl-bank" />

          <Statement pictures={walls} />

          <section id="rooms" aria-label="Rooms">
            <ul className="sl-rooms">
              {rooms.map(({ title, text, image, focus }, i) => (
                <li key={title}>
                  <article
                    style={
                      {
                        // While the next room slides over this one, it steps back. The last one stays.
                        "--from": `${(i / Math.max(1, rooms.length - 1)) * 100}%`,
                        "--to": `${((i + 1) / Math.max(1, rooms.length - 1)) * 100}%`,
                      } as CSSProperties
                    }
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element -- plain img keeps it framework-free */}
                    <img src={image} alt="" loading="lazy" style={{ objectPosition: focus }} />
                    <h2>{title}</h2>
                    <p>{text}</p>
                  </article>
                </li>
              ))}
            </ul>
          </section>

          <Walls pictures={walls} />

          <div className="sl-night">
            {/* eslint-disable-next-line @next/next/no-img-element -- plain img keeps it framework-free */}
            <img src={clouds} alt="" loading="lazy" className="sl-night-clouds" />
            <section id="visit" className="sl-visit">
              <h2>The lift leaves at sunrise</h2>
              <div className="sl-ticket">
                {rooms[0] && (
                  // eslint-disable-next-line @next/next/no-img-element -- plain img keeps it framework-free
                  <img src={rooms[0].image} alt="" loading="lazy" style={{ objectPosition: rooms[0].focus }} />
                )}
                <div className="sl-ticket-main">
                  <p className="sl-ticket-name">{name}</p>
                  <p>Admits one, any day you like</p>
                  <dl>
                    {TICKET.map(({ term, detail }) => (
                      <div key={term}>
                        <dt>{term}</dt>
                        <dd>{detail}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
                <div className="sl-stub">
                  <span aria-hidden className="sl-barcode" />
                  <a href={bookHref} className="sl-button sl-dark">
                    Book a visit
                  </a>
                </div>
              </div>
            </section>
            <footer>
              <span>{name}, above the clouds</span>
              <a href="#top">Back to sunrise</a>
            </footer>
          </div>
        </div>
      </div>
    </div>
  );
}

// One sentence that lights up word by word as it scrolls past.
function Statement({ pictures }: { pictures: SkyPicture[] }) {
  const parts = STATEMENT.flatMap<string | number>((part) =>
    typeof part === "string" ? part.split(" ") : part,
  );
  return (
    <section className="sl-statement">
      <p style={{ "--parts": parts.length } as CSSProperties}>
        {parts.map((part, i) => (
          <span key={i} style={{ "--i": i } as CSSProperties}>
            {typeof part === "string" ? (
              part
            ) : (
              pictures[part] && (
                // eslint-disable-next-line @next/next/no-img-element -- plain img keeps it framework-free
                <img src={pictures[part].image} alt="" loading="lazy" />
              )
            )}{" "}
          </span>
        ))}
      </p>
    </section>
  );
}

// Narrow strips of every picture. Pointing at one, or focusing it, opens it.
function Walls({ pictures }: { pictures: SkyPicture[] }) {
  const [open, setOpen] = useState(0);
  return (
    <section id="walls" className="sl-walls">
      <h2>On the walls this week</h2>
      <ul>
        {pictures.map(({ title, image }, i) => (
          <li key={title} data-open={i === open || undefined}>
            <button
              type="button"
              aria-pressed={i === open}
              onClick={() => setOpen(i)}
              onFocus={() => setOpen(i)}
              onPointerEnter={(event) => event.pointerType === "mouse" && setOpen(i)}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- plain img keeps it framework-free */}
              <img src={image} alt="" loading="lazy" />
              <span>{title}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

const CSS = `
.sl-root {
  --ink: #171038;
  --paper: #fff6e8;
  --gutter: clamp(1.25rem, 4vw, 4rem);
  --bank: max(120vw, 70rem);
  --serif: "Shippori Mincho B1", "Hiragino Mincho ProN", "Yu Mincho", Georgia, serif;
  --ease: cubic-bezier(0.2, 0.7, 0.2, 1);
  /* When the camera lands. */
  --landed: calc(0.7s + (var(--count) - 1) * 0.12s + 2s);
  color: #fff;
  color-scheme: dark;
  font: 500 1.0625rem/1.5 "Instrument Sans", system-ui, sans-serif;
  letter-spacing: -0.01em;
}
/* :where() keeps these resets weaker than every rule below. */
:where(.sl-root) :where(h1, h2, p, ul, dl, dd) {
  margin: 0;
  padding: 0;
  list-style: none;
}
:where(.sl-root) h2 {
  font: 600 clamp(2.5rem, 6.4vw, 6rem) / 1.02 var(--serif);
  letter-spacing: -0.04em;
  text-wrap: balance;
}
:where(.sl-root) a {
  color: inherit;
  text-decoration: none;
}
.sl-root :is(a, button):focus-visible {
  outline: 3px solid #fff;
  outline-offset: 3px;
}
.sl-hidden {
  position: absolute;
  clip-path: inset(50%);
}
.sl-root[data-covered] .sky-root {
  visibility: hidden;
}
.sl-root[data-covered] .sky-root * {
  animation-play-state: paused;
}
.sl-page {
  position: relative;
}

/* The name stands between the sky and the ring, with its feet in the clouds. */
.sl-root .sky-stage {
  top: 35%;
}
/* Lower than the scene has them, so the first and last letters stay readable. */
.sl-root .sky-clouds {
  translate: 0 14%;
}
.sl-sign {
  position: absolute;
  inset: auto 0 17svh;
  /* Wide enough to fill the window whatever the name's length. */
  font: 600 min(calc(112vw / var(--letters)), 55svh) / 0.8 var(--serif);
  letter-spacing: -0.06em;
  text-align: center;
  text-transform: uppercase;
  white-space: nowrap;
  animation: sl-climb 2s calc(var(--landed) - 1s) var(--ease) both;
}
@keyframes sl-climb {
  from {
    opacity: 0;
    transform: translateY(70%);
  }
}
.sl-enter {
  animation: sl-enter 0.9s var(--landed) var(--ease) both;
}
.sky-root:not([data-ready]) ~ .sl-page .sl-enter {
  animation-play-state: paused;
}
@keyframes sl-enter {
  from {
    opacity: 0;
    translate: 0 1rem;
    visibility: hidden;
  }
}

.sl-bar {
  position: absolute;
  z-index: 10;
  top: 1rem;
  left: 50%;
  display: flex;
  align-items: center;
  gap: 2rem;
  padding: 0.4rem 0.4rem 0.4rem 1.5rem;
  border-radius: 99rem;
  background: rgb(255 255 255 / 0.72);
  color: var(--ink);
  transform: translateX(-50%);
  backdrop-filter: blur(18px) saturate(1.4);
}
.sl-bar nav {
  display: flex;
  gap: 1.5rem;
  font-size: 0.9375rem;
  white-space: nowrap;
}
.sl-root .sl-bar a:not(.sl-button):focus-visible {
  outline-color: var(--ink);
}
.sl-bar nav a:hover,
.sl-night footer a:hover {
  text-decoration: underline;
  text-underline-offset: 0.3em;
}
.sl-brand {
  font: 600 1.375rem/1 var(--serif);
}
@media (max-width: 639px) {
  .sl-bar nav {
    display: none;
  }
}

.sl-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 3.5rem;
  padding: 0 2rem;
  border-radius: 99rem;
  background: var(--ink);
  color: #fff;
  font-weight: 600;
  white-space: nowrap;
  transition: background-color 0.2s, scale 0.2s;
}
.sl-button:hover {
  background: #3a2b86;
}
.sl-button:active {
  scale: 0.97;
}
.sl-small {
  min-height: 2.75rem;
  padding: 0 1.35rem;
  font-size: 0.9375rem;
}
.sl-root .sl-dark:focus-visible {
  outline-color: var(--ink);
}

.sl-hero {
  display: flex;
  align-items: flex-end;
  height: 100svh;
  padding: 0 var(--gutter) clamp(1.5rem, 4svh, 2.5rem);
  color: var(--ink);
}
.sl-hero > div {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 1rem 2rem;
  width: 100%;
}
.sl-hero h1 {
  font-size: clamp(1.25rem, 1.9vw, 1.75rem);
  font-weight: 600;
  letter-spacing: -0.03em;
}
@media (max-width: 639px) {
  .sl-hero > div {
    flex-direction: column;
    text-align: center;
  }
  .sl-sign {
    bottom: 27svh;
  }
  .sl-root .sky-clouds {
    translate: none;
  }
}

/* Solid from here down. The cloud bank sits on its top edge and melts into it. */
.sl-body {
  position: relative;
  margin-top: calc(var(--bank) * 0.291);
  background: linear-gradient(#a78fce, #55418f 12rem, var(--ink) 30rem);
  overflow-x: clip;
  overflow-y: visible;
}
.sl-bank {
  position: absolute;
  top: calc(var(--bank) * -0.291);
  left: 50%;
  width: var(--bank);
  max-width: none;
  height: auto;
  translate: -50%;
  pointer-events: none;
  mask-image: linear-gradient(#000 80%, transparent);
}

.sl-statement {
  position: relative;
  max-width: 82rem;
  margin: 0 auto;
  padding: clamp(14rem, 24vw, 22rem) var(--gutter) clamp(6rem, 14vw, 13rem);
}
.sl-statement p {
  font: 600 clamp(2.1rem, 5.6vw, 5.25rem) / 1.14 var(--serif);
  letter-spacing: -0.04em;
}
.sl-statement img {
  display: inline-block;
  width: 1.7em;
  height: 0.8em;
  object-fit: cover;
  margin: 0 0.06em;
  object-position: 50% 22%;
  border-radius: 99rem;
  vertical-align: -0.06em;
}

.sl-rooms li {
  position: sticky;
  top: 0;
  height: 100svh;
  padding: clamp(0.5rem, 1vw, 1rem);
}
.sl-rooms article {
  position: relative;
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  align-content: flex-end;
  justify-content: space-between;
  gap: 1rem 3rem;
  height: 100%;
  padding: clamp(1.5rem, 3vw, 3rem);
  overflow: hidden;
  border-radius: clamp(1.25rem, 2.4vw, 2.25rem);
  background: var(--ink);
}
.sl-rooms img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
/* Shade for the words. */
.sl-rooms article::after {
  content: "";
  position: absolute;
  inset: 45% 0 0;
  background: linear-gradient(transparent, rgb(12 8 34 / 0.82));
}
.sl-rooms :is(h2, p) {
  position: relative;
  z-index: 1;
}
.sl-rooms h2 {
  font-size: clamp(3.25rem, 11.5vw, 11rem);
  line-height: 0.9;
  letter-spacing: -0.055em;
}
.sl-rooms p {
  max-width: 21rem;
  font-size: 1.125rem;
  line-height: 1.45;
}

.sl-walls {
  padding: clamp(6rem, 13vw, 12rem) var(--gutter) 0;
}
.sl-walls ul {
  --height: clamp(26rem, 78svh, 44rem);
  display: flex;
  gap: clamp(0.3rem, 0.7vw, 0.65rem);
  height: var(--height);
  margin-top: clamp(2rem, 4vw, 3.5rem);
}
.sl-walls li {
  flex: 1 1 0;
  min-width: 0;
  transition: flex 0.7s var(--ease);
}
.sl-walls li[data-open] {
  flex: 0 1 min(calc(var(--height) * 0.72), 58vw);
}
.sl-walls button {
  position: relative;
  display: block;
  width: 100%;
  height: 100%;
  padding: 0;
  overflow: hidden;
  border: 0;
  border-radius: clamp(0.75rem, 1.6vw, 1.5rem);
  background: none;
  color: inherit;
  font: inherit;
  cursor: pointer;
}
.sl-walls img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: 50% 15%;
  filter: brightness(0.6);
  transition: filter 0.7s;
}
.sl-walls [data-open] img {
  filter: none;
}
.sl-walls span {
  position: absolute;
  inset: auto 0 0;
  padding: 4rem 1.5rem 1.25rem;
  background: linear-gradient(transparent, rgb(12 8 34 / 0.8));
  font: 600 1.75rem/1.1 var(--serif);
  letter-spacing: -0.03em;
  text-align: left;
  white-space: nowrap;
  opacity: 0;
  transition: opacity 0.2s;
}
.sl-walls [data-open] span {
  opacity: 1;
  transition: opacity 0.5s 0.3s;
}

/* Too narrow for strips: a row to swipe through instead. */
@media (max-width: 639px) {
  .sl-walls ul {
    --height: 27rem;
    margin-inline: calc(var(--gutter) * -1);
    padding-inline: var(--gutter);
    overflow-x: auto;
    scroll-snap-type: x mandatory;
    scroll-padding-inline: var(--gutter);
    scrollbar-width: none;
  }
  .sl-walls :is(li, li[data-open]) {
    flex: 0 0 72vw;
    scroll-snap-align: start;
  }
  .sl-walls img {
    filter: none;
  }
  .sl-walls span {
    opacity: 1;
  }
  .sl-walls button:focus-visible {
    outline-offset: -3px;
  }
}

.sl-night {
  position: relative;
  overflow: hidden;
  background:
    radial-gradient(circle at 12% 26%, #fff 1px, transparent 2px),
    radial-gradient(circle at 23% 42%, #ffe9b8 1.5px, transparent 2.5px),
    radial-gradient(circle at 34% 14%, #fff 1px, transparent 2px),
    radial-gradient(circle at 58% 11%, #fff 1.5px, transparent 2.5px),
    radial-gradient(circle at 71% 22%, #ffe9b8 1px, transparent 2px),
    radial-gradient(circle at 88% 37%, #fff 1.5px, transparent 2.5px),
    radial-gradient(circle at 94% 16%, #fff 1px, transparent 2px);
}
.sl-night-clouds {
  position: absolute;
  bottom: calc(var(--bank) * -0.11);
  left: 50%;
  width: var(--bank);
  max-width: none;
  height: auto;
  translate: -50%;
  /* Moonlit: greyed, then tinted the violet of the sky. */
  filter: grayscale(1) brightness(0.36) sepia(1) hue-rotate(212deg) saturate(2.2);
}
.sl-visit {
  position: relative;
  display: grid;
  justify-items: center;
  gap: clamp(2.5rem, 5vw, 4.5rem);
  padding: clamp(8rem, 16vw, 14rem) var(--gutter) clamp(6rem, 12vw, 11rem);
  text-align: center;
}
.sl-ticket {
  --notch: 1rem;
  --stub: 14rem;
  display: grid;
  grid-template-columns: 15rem 1fr var(--stub);
  width: min(100%, 62rem);
  border-radius: 1.25rem;
  background: var(--paper);
  color: var(--ink);
  text-align: left;
  /* Two bites where the stub tears off. */
  mask:
    radial-gradient(circle at calc(100% - var(--stub)) 0, transparent var(--notch), #000 calc(var(--notch) + 0.5px)) top / 100% 51% no-repeat,
    radial-gradient(circle at calc(100% - var(--stub)) 100%, transparent var(--notch), #000 calc(var(--notch) + 0.5px)) bottom / 100% 51% no-repeat;
  overflow: hidden;
  rotate: -2deg;
  transition: rotate 0.6s var(--ease);
}
.sl-ticket:is(:hover, :focus-within) {
  rotate: 0deg;
}
.sl-ticket > img {
  width: 100%;
  height: 100%;
  min-height: 100%;
  object-fit: cover;
}
.sl-ticket-main {
  padding: clamp(1.5rem, 3vw, 2.5rem);
}
.sl-ticket-name {
  margin-bottom: 0.4rem;
  font: 600 clamp(3.5rem, 7vw, 5.5rem) / 0.9 var(--serif);
  letter-spacing: -0.05em;
}
.sl-ticket dl {
  display: flex;
  flex-wrap: wrap;
  gap: 1rem 2rem;
  margin-top: 2.25rem;
}
.sl-ticket dt {
  font-size: 0.875rem;
  opacity: 0.7;
}
.sl-ticket dd {
  font-size: 1.1875rem;
  font-weight: 600;
  letter-spacing: -0.02em;
}
.sl-stub {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  gap: 1.5rem;
  padding: 2rem 1.25rem;
  border-left: 2px dashed rgb(23 16 56 / 0.3);
}
.sl-barcode {
  flex: 1;
  width: 100%;
  min-height: 4rem;
  background: repeating-linear-gradient(90deg, var(--ink) 0 2px, transparent 2px 5px, var(--ink) 5px 9px, transparent 9px 11px, var(--ink) 11px 12px, transparent 12px 16px);
}
.sl-stub .sl-button {
  width: 100%;
  padding: 0 1rem;
}
@media (max-width: 859px) {
  .sl-ticket {
    grid-template-columns: 1fr;
    max-width: 24rem;
    mask: none;
  }
  .sl-ticket > img {
    min-height: 0;
    aspect-ratio: 16 / 10;
  }
  .sl-stub {
    border-top: 2px dashed rgb(23 16 56 / 0.3);
    border-left: 0;
  }
}
.sl-night footer {
  position: relative;
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 0.5rem 2rem;
  padding: 1.75rem var(--gutter);
}

@media (prefers-reduced-motion: no-preference) {
  :root:has(.sl-root) {
    scroll-behavior: smooth;
  }
  /* Without scroll-driven animations the words are lit and the rooms simply slide over. */
  @supports (animation-timeline: view()) {
    .sl-statement p {
      view-timeline: --statement;
    }
    .sl-statement span {
      animation: sl-light linear both;
      animation-timeline: --statement;
      animation-range: cover calc(18% + var(--i) / var(--parts) * 36%) cover calc(26% + var(--i) / var(--parts) * 36%);
    }
    .sl-rooms {
      view-timeline: --rooms;
    }
    .sl-rooms li:not(:last-child) article {
      animation: sl-recede linear both;
      animation-timeline: --rooms;
      animation-range: contain var(--from) contain var(--to);
    }
  }
}
@keyframes sl-light {
  from {
    opacity: 0.16;
  }
}
@keyframes sl-recede {
  to {
    scale: 0.9;
    filter: brightness(0.35);
  }
}
@media (prefers-reduced-motion: reduce) {
  .sl-root * {
    animation: none !important;
    transition: none !important;
  }
}
`;
