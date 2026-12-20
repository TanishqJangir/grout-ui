import type { CSSProperties } from "react";
import "@fontsource/dela-gothic-one/400.css";
import Image from "next/image";
import { AnimatedBackground } from "./animated-background";
import { Phone } from "./phone";
import { PictureButton, PreviewProvider, TodayButton } from "./preview";
import { Rainbow } from "./rainbow";
import { PICTURES, WEEK } from "./week";
import { WeekStage } from "./week-stage";
import { cn } from "@/lib/utils";
import styles from "./nanairo.module.css";

const STATEMENT =
  "In Japanese, every day of the week is named after something in the sky: the moon, the sun and five planets. So here, every day gets its own colour.".split(
    " ",
  );

const GUIDES = [
  {
    phone: "iPhone",
    steps: [
      "Save seven wallpapers, one from each day.",
      "Touch and hold your lock screen, then tap the plus button.",
      "Choose Photo Shuffle, pick your seven and set it to Daily.",
    ],
  },
  {
    phone: "Android",
    steps: [
      "Save the wallpaper you want.",
      "Touch and hold an empty part of your home screen, then open the wallpaper settings.",
      "Pick the picture from your photos and set it on your lock screen.",
    ],
  },
];

export function Nanairo() {
  return (
    <div id="top" className={styles.page}>
      <PreviewProvider>
        {/* The hero stays put while the next section's clouds roll up over it. */}
        <div className={styles.opening}>
          <section className={styles.hero}>
            <div className={styles.scene}>
              <AnimatedBackground />
            </div>
            <header className={styles.bar}>
              <a href="#top" aria-label="Nanairo" className={styles.brand}>
                {[..."Nanairo"].map((letter, i) => (
                  <span key={i} aria-hidden style={{ "--i": i } as CSSProperties}>
                    <span>{letter}</span>
                  </span>
                ))}
              </a>
              <nav aria-label="Main" className={styles.enter}>
                <a href="#week">The week</a>
                <a href="#wall">The wall</a>
                <a href="#setup">Set it up</a>
              </nav>
            </header>
            <div className={styles.pitch}>
              <h1 className={styles.enter}>Seven days, seven skies</h1>
              <p className={styles.enter}>
                Anime wallpapers for your lock screen, with a colour for every day of the week.
              </p>
              <TodayButton className={cn(styles.button, styles.enter)} />
            </div>
          </section>

          <section className={styles.statement}>
            <Image
              src="/demo/nanairo/clouds.webp"
              alt=""
              width={2200}
              height={820}
              loading="eager"
              sizes="(max-width: 767px) 84rem, max(116vw, 60rem)"
              className={styles.front}
            />
            <p style={{ "--count": STATEMENT.length } as CSSProperties}>
              {STATEMENT.map((word, i) => (
                <span key={i} style={{ "--i": i } as CSSProperties}>
                  {word}{" "}
                </span>
              ))}
            </p>
          </section>
        </div>

        <WeekStage />

        <section id="wall" className={styles.wall}>
          <h2>All thirty, on one wall</h2>
          <p>Pick one to see it with the clock on.</p>
          <ul>
            {PICTURES.map((picture) => (
              <li key={picture.src}>
                <PictureButton picture={picture} className={styles.tile}>
                  <Image
                    src={picture.src}
                    alt=""
                    fill
                    sizes="(min-width: 768px) 18vw, 31vw"
                    className="object-cover"
                  />
                </PictureButton>
                <span aria-hidden>{picture.title}</span>
              </li>
            ))}
          </ul>
        </section>

        <section id="setup" className={styles.setup}>
          <div>
            <h2>Put the week on your phone</h2>
            <div className={styles.guides}>
              {GUIDES.map(({ phone, steps }) => (
                <div key={phone}>
                  <h3>{phone}</h3>
                  <ol>
                    {steps.map((step) => (
                      <li key={step}>{step}</li>
                    ))}
                  </ol>
                </div>
              ))}
            </div>
          </div>
          <Phone label="Good morning" className={styles.phone}>
            <span className={styles.reel}>
              {/* Monday again at the end, so the loop has no seam. */}
              {[...WEEK, WEEK[0]].map(({ pictures: [picture] }, i) => (
                <span key={i}>
                  <Image src={picture.src} alt="" fill loading="eager" sizes="24rem" className="object-cover" />
                </span>
              ))}
            </span>
          </Phone>
        </section>

        <section className={styles.ending}>
          <Image src="/demo/nanairo/sky.webp" alt="" fill sizes="100vw" className={styles.dusk} />
          <Rainbow buttonClass={styles.button} />
          <Image
            src="/demo/nanairo/clouds.webp"
            alt=""
            width={2200}
            height={820}
            sizes="(max-width: 767px) 84rem, max(116vw, 60rem)"
            className={styles.bank}
          />
          <footer>
            <p>
              Nanairo <span lang="ja">七色</span> is Japanese for seven colours.
            </p>
            <a href="#top">Back to the top</a>
          </footer>
        </section>
      </PreviewProvider>
    </div>
  );
}
