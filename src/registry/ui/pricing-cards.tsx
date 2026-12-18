import type { CSSProperties } from 'react'

// Tabler icons for the lines of a price card, as 24×24 stroke paths.
const FEATURE_ICONS = {
  article: [
    "M3 6a2 2 0 0 1 2 -2h14a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2l0 -12",
    "M7 8h10",
    "M7 12h10",
    "M7 16h10",
  ],
  bolt: ["M13 3l0 7l6 0l-8 11l0 -7l-6 0l8 -11"],
  book: [
    "M3 19a9 9 0 0 1 9 0a9 9 0 0 1 9 0",
    "M3 6a9 9 0 0 1 9 0a9 9 0 0 1 9 0",
    "M3 6l0 13",
    "M12 6l0 13",
    "M21 6l0 13",
  ],
  "brand-nextjs": ["M9 15v-6l7.745 10.65a9 9 0 1 1 2.255 -1.993", "M15 12v-3"],
  browser: [
    "M4 8h16",
    "M4 6a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2l0 -12",
    "M8 4v4",
  ],
  bulb: [
    "M3 12h1m8 -9v1m8 8h1m-15.4 -6.4l.7 .7m12.1 -.7l-.7 .7",
    "M9 16a5 5 0 1 1 6 0a3.5 3.5 0 0 0 -1 3a2 2 0 0 1 -4 0a3.5 3.5 0 0 0 -1 -3",
    "M9.7 17l4.6 0",
  ],
  "chart-line": ["M4 19l16 0", "M4 15l4 -6l4 2l4 -5l4 4"],
  components: [
    "M3 12l3 3l3 -3l-3 -3l-3 3",
    "M15 12l3 3l3 -3l-3 -3l-3 3",
    "M9 6l3 3l3 -3l-3 -3l-3 3",
    "M9 18l3 3l3 -3l-3 -3l-3 3",
  ],
  database: [
    "M4 6a8 3 0 1 0 16 0a8 3 0 1 0 -16 0",
    "M4 6v6a8 3 0 0 0 16 0v-6",
    "M4 12v6a8 3 0 0 0 16 0v-6",
  ],
  "device-mobile": [
    "M6 5a2 2 0 0 1 2 -2h8a2 2 0 0 1 2 2v14a2 2 0 0 1 -2 2h-8a2 2 0 0 1 -2 -2v-14",
    "M11 4h2",
    "M12 17v.01",
  ],
  files: [
    "M15 3v4a1 1 0 0 0 1 1h4",
    "M18 17h-7a2 2 0 0 1 -2 -2v-10a2 2 0 0 1 2 -2h4l5 5v7a2 2 0 0 1 -2 2",
    "M16 17v2a2 2 0 0 1 -2 2h-7a2 2 0 0 1 -2 -2v-10a2 2 0 0 1 2 -2h2",
  ],
  forms: [
    "M12 3a3 3 0 0 0 -3 3v12a3 3 0 0 0 3 3",
    "M6 3a3 3 0 0 1 3 3v12a3 3 0 0 1 -3 3",
    "M13 7h7a1 1 0 0 1 1 1v8a1 1 0 0 1 -1 1h-7",
    "M5 7h-1a1 1 0 0 0 -1 1v8a1 1 0 0 0 1 1h1",
    "M17 12h.01",
    "M13 12h.01",
  ],
  headset: [
    "M4 14v-3a8 8 0 1 1 16 0v3",
    "M18 19c0 1.657 -2.686 3 -6 3",
    "M4 14a2 2 0 0 1 2 -2h1a2 2 0 0 1 2 2v3a2 2 0 0 1 -2 2h-1a2 2 0 0 1 -2 -2v-3",
    "M15 14a2 2 0 0 1 2 -2h1a2 2 0 0 1 2 2v3a2 2 0 0 1 -2 2h-1a2 2 0 0 1 -2 -2v-3",
  ],
  "heart-handshake": [
    "M19.5 12.572l-7.5 7.428l-7.5 -7.428a5 5 0 1 1 7.5 -6.566a5 5 0 1 1 7.5 6.572",
    "M12 6l-3.293 3.293a1 1 0 0 0 0 1.414l.543 .543c.69 .69 1.81 .69 2.5 0l1 -1a3.182 3.182 0 0 1 4.5 0l2.25 2.25",
    "M12.5 15.5l2 2",
    "M15 13l2 2",
  ],
  language: [
    "M9 6.371c0 4.418 -2.239 6.629 -5 6.629",
    "M4 6.371h7",
    "M5 9c0 2.144 2.252 3.908 6 4",
    "M12 20l4 -9l4 9",
    "M19.1 18h-6.2",
    "M6.694 3l.793 .582",
  ],
  "layout-dashboard": [
    "M5 4h4a1 1 0 0 1 1 1v6a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1v-6a1 1 0 0 1 1 -1",
    "M5 16h4a1 1 0 0 1 1 1v2a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1v-2a1 1 0 0 1 1 -1",
    "M15 12h4a1 1 0 0 1 1 1v6a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1v-6a1 1 0 0 1 1 -1",
    "M15 4h4a1 1 0 0 1 1 1v2a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1v-2a1 1 0 0 1 1 -1",
  ],
  "layout-grid": [
    "M4 5a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v4a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1l0 -4",
    "M14 5a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v4a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1l0 -4",
    "M4 15a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v4a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1l0 -4",
    "M14 15a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v4a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1l0 -4",
  ],
  lifebuoy: [
    "M8 12a4 4 0 1 0 8 0a4 4 0 1 0 -8 0",
    "M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0",
    "M15 15l3.35 3.35",
    "M9 15l-3.35 3.35",
    "M5.65 5.65l3.35 3.35",
    "M18.35 5.65l-3.35 3.35",
  ],
  messages: [
    "M21 14l-3 -3h-7a1 1 0 0 1 -1 -1v-6a1 1 0 0 1 1 -1h9a1 1 0 0 1 1 1v10",
    "M14 15v2a1 1 0 0 1 -1 1h-7l-3 3v-10a1 1 0 0 1 1 -1h2",
  ],
  palette: [
    "M12 21a9 9 0 0 1 0 -18c4.97 0 9 3.582 9 8c0 1.06 -.474 2.078 -1.318 2.828c-.844 .75 -1.989 1.172 -3.182 1.172h-2.5a2 2 0 0 0 -1 3.75a1.3 1.3 0 0 1 -1 2.25",
    "M7.5 10.5a1 1 0 1 0 2 0a1 1 0 1 0 -2 0",
    "M11.5 7.5a1 1 0 1 0 2 0a1 1 0 1 0 -2 0",
    "M15.5 10.5a1 1 0 1 0 2 0a1 1 0 1 0 -2 0",
  ],
  photo: [
    "M15 8h.01",
    "M3 6a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v12a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3v-12",
    "M3 16l5 -5c.928 -.893 2.072 -.893 3 0l5 5",
    "M14 14l1 -1c.928 -.893 2.072 -.893 3 0l3 3",
  ],
  rocket: [
    "M4 13a8 8 0 0 1 7 7a6 6 0 0 0 3 -5a9 9 0 0 0 6 -8a3 3 0 0 0 -3 -3a9 9 0 0 0 -8 6a6 6 0 0 0 -5 3",
    "M7 14a6 6 0 0 0 -3 6a6 6 0 0 0 6 -3",
    "M14 9a1 1 0 1 0 2 0a1 1 0 1 0 -2 0",
  ],
  seo: [
    "M7 8h-3a1 1 0 0 0 -1 1v2a1 1 0 0 0 1 1h2a1 1 0 0 1 1 1v2a1 1 0 0 1 -1 1h-3",
    "M14 16h-4v-8h4",
    "M11 12h2",
    "M17 9a1 1 0 0 1 1 -1h2a1 1 0 0 1 1 1v6a1 1 0 0 1 -1 1h-2a1 1 0 0 1 -1 -1l0 -6",
  ],
  sitemap: [
    "M3 17a2 2 0 0 1 2 -2h2a2 2 0 0 1 2 2v2a2 2 0 0 1 -2 2h-2a2 2 0 0 1 -2 -2l0 -2",
    "M15 17a2 2 0 0 1 2 -2h2a2 2 0 0 1 2 2v2a2 2 0 0 1 -2 2h-2a2 2 0 0 1 -2 -2l0 -2",
    "M9 5a2 2 0 0 1 2 -2h2a2 2 0 0 1 2 2v2a2 2 0 0 1 -2 2h-2a2 2 0 0 1 -2 -2l0 -2",
    "M6 15v-1a2 2 0 0 1 2 -2h8a2 2 0 0 1 2 2v1",
    "M12 9l0 3",
  ],
  sparkles: [
    "M16 18a2 2 0 0 1 2 2a2 2 0 0 1 2 -2a2 2 0 0 1 -2 -2a2 2 0 0 1 -2 2m0 -12a2 2 0 0 1 2 2a2 2 0 0 1 2 -2a2 2 0 0 1 -2 -2a2 2 0 0 1 -2 2m-7 12a6 6 0 0 1 6 -6a6 6 0 0 1 -6 -6a6 6 0 0 1 -6 6a6 6 0 0 1 6 6",
  ],
  "stack-2": ["M12 4l-8 4l8 4l8 -4l-8 -4", "M4 12l8 4l8 -4", "M4 16l8 4l8 -4"],
  "target-arrow": [
    "M11 12a1 1 0 1 0 2 0a1 1 0 1 0 -2 0",
    "M12 7a5 5 0 1 0 5 5",
    "M13 3.055a9 9 0 1 0 7.941 7.945",
    "M15 6v3h3l3 -3h-3v-3l-3 3",
    "M15 9l-3 3",
  ],
  "trending-up": ["M3 17l6 -6l4 4l8 -8", "M14 7l7 0l0 7"],
  "user-plus": [
    "M8 7a4 4 0 1 0 8 0a4 4 0 0 0 -8 0",
    "M16 19h6",
    "M19 16v6",
    "M6 21v-2a4 4 0 0 1 4 -4h4",
  ],
  "users-group": [
    "M10 13a2 2 0 1 0 4 0a2 2 0 0 0 -4 0",
    "M8 21v-1a2 2 0 0 1 2 -2h4a2 2 0 0 1 2 2v1",
    "M15 5a2 2 0 1 0 4 0a2 2 0 0 0 -4 0",
    "M17 10h2a2 2 0 0 1 2 2v1",
    "M5 5a2 2 0 1 0 4 0a2 2 0 0 0 -4 0",
    "M3 13v-1a2 2 0 0 1 2 -2h2",
  ],
  wand: [
    "M6 21l15 -15l-3 -3l-15 15l3 3",
    "M15 6l3 3",
    "M9 3a2 2 0 0 0 2 2a2 2 0 0 0 -2 2a2 2 0 0 0 -2 -2a2 2 0 0 0 2 -2",
    "M19 13a2 2 0 0 0 2 2a2 2 0 0 0 -2 2a2 2 0 0 0 -2 -2a2 2 0 0 0 2 -2",
  ],
  "world-search": [
    "M21 12a9 9 0 1 0 -9 9",
    "M3.6 9h16.8",
    "M3.6 15h7.9",
    "M11.5 3a17 17 0 0 0 0 18",
    "M12.5 3a16.984 16.984 0 0 1 2.574 8.62",
    "M15 18a3 3 0 1 0 6 0a3 3 0 1 0 -6 0",
    "M20.2 20.2l1.8 1.8",
  ],
} satisfies Record<string, string[]>

export type FeatureIconName = keyof typeof FEATURE_ICONS

/** A line of what is included. */
export type PricingFeature = { icon: FeatureIconName; text: string }

export type PricingPlan = {
  name: string
  description: string
  price: string
  /** Small text beside the price. */
  priceNote?: string
  button: string
  /** Where the button goes. */
  href: string
  features: PricingFeature[]
  /** The dark "Most popular" card; one plan at most. */
  featured?: boolean
  /** Short lines under the price: delivery time, rounds. */
  details?: string[]
  /** A closing line such as "Everything in Launch". */
  plus?: string
  /** "Extra page $200", shown in its own box. */
  addOn?: string
}

const cx = (...classes: (string | false | undefined)[]) => classes.filter(Boolean).join(' ')

// The buttons' bevels. light-dark() follows the page's
// color-scheme, so they turn with data-theme or the system setting.
const CSS = `
.pc-rim {
  --pc-rim: #ffffff1a;
  box-shadow:
    inset 0 1px 0 0 #fff,
    inset 0 -1px 0 0 #00000029,
    0 0 0 1px #0000008c,
    0 0 0 2px var(--pc-rim),
    0 6px 16px -8px light-dark(#00000059, #000c);
}
.pc-rim:focus-visible {
  --pc-rim: color-mix(in oklab, #cd1c18 70%, transparent);
}
.pc-secondary {
  color: var(--foreground);
  background-color: light-dark(#fff, #ffffff0a);
  transition: background-color 0.2s, color 0.2s, box-shadow 0.2s, transform 0.2s;
  box-shadow:
    inset 0 1px light-dark(#fffc, #ffffff0f),
    inset 0 -1px light-dark(#0000000a, #0003),
    0 0 0 1px light-dark(#00000014, #ffffff14);
}
.pc-secondary:hover {
  box-shadow:
    inset 0 1px light-dark(#ffffffe6, #ffffff1f),
    inset 0 -1px light-dark(#0000000a, #0003),
    0 0 0 1px light-dark(#00000024, #ffffff29),
    0 2px 8px -2px light-dark(#00000014, #0006);
}
.pc-secondary:active {
  transform: scale(0.985);
  box-shadow:
    inset 0 2px 4px light-dark(#0000000f, #0000004d),
    0 0 0 1px light-dark(#0000001a, #ffffff1a);
}
.pc-secondary:focus-visible {
  outline: none;
  box-shadow:
    inset 0 1px 0 0 light-dark(#fffc, #ffffff14),
    inset 0 -1px 0 0 light-dark(#0000000a, #0003),
    0 0 0 1px light-dark(#0000001f, #ffffff24),
    0 0 0 3px light-dark(rgb(113 113 122 / 0.35), rgb(113 113 122 / 0.45));
}
`

const LIGHT_CARD = 'bg-muted ring-border dark:bg-black dark:ring-neutral-800/60'
const SECONDARY =
  'pc-secondary group/wsec relative inline-flex items-center justify-center rounded-xl font-semibold select-none whitespace-nowrap outline-none h-10 px-5 text-sm gap-2 w-full'
const ON_COLOR =
  'pc-rim group/wbtn relative inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl font-medium bg-gradient-to-b shadow-[inset_0_1px_0_rgba(255,255,255,0.18)] transition-[filter,transform,box-shadow] duration-200 ease-out outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-background active:scale-[0.985] h-10 px-5 text-sm from-white via-white to-neutral-200 text-black hover:brightness-[0.96] focus-visible:ring-white w-full'

/** White text on the featured card; its coloured top uses slightly stronger greys than its black body. */
const onDark = (muted: number, border: number) =>
  ({
    '--foreground': '#ffffff',
    '--muted-foreground': `rgba(255,255,255,${muted})`,
    '--border': `rgba(255,255,255,${border})`,
  }) as CSSProperties

// Up to three plans side by side, the featured one in chili red.
export function PricingCards({
  plans,
  className,
}: {
  plans: PricingPlan[]
  className?: string
}) {
  return (
    <div className={cx('w-full', className)}>
      <style>{CSS}</style>
      <div
        className={cx(
          'grid gap-6 lg:items-stretch lg:gap-5',
          plans.length === 1 && 'mx-auto max-w-md',
          plans.length === 2 && 'mx-auto max-w-md lg:max-w-4xl lg:grid-cols-2',
          plans.length > 2 && 'lg:grid-cols-3',
        )}
      >
        {plans.map((plan, i) => (
          <PlanCard key={i} plan={plan} />
        ))}
      </div>
    </div>
  )
}

function PlanCard({ plan }: { plan: PricingPlan }) {
  const { featured } = plan;
  return (
    <article className="relative h-full">
      {featured && (
        <div className="pointer-events-none absolute -top-3 left-1/2 z-10 -translate-x-1/2">
          <span className="relative inline-flex items-center overflow-hidden rounded-full bg-gradient-to-b from-[#f15a45] via-[#cd1c18] to-[#9b1313] px-3 py-1 text-[11px] font-medium tracking-[0.02em] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]">
            Most popular
            <span
              aria-hidden="true"
              className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/40 to-transparent"
            />
          </span>
        </div>
      )}
      <div
        className={cx(
          "flex h-full flex-col overflow-hidden rounded-2xl ring-1",
          featured
            ? "bg-black ring-neutral-800 shadow-[0_0_0_1px_rgba(0,0,0,.04),0_2px_8px_rgba(0,0,0,.06),0_28px_50px_-22px_rgba(0,0,0,.55)]"
            : LIGHT_CARD,
        )}
        style={featured ? onDark(0.6, 0.1) : undefined}
      >
        <div
          className={cx(
            "relative m-1.5 flex flex-col overflow-hidden rounded-xl border p-6 lg:min-h-[19.5rem]",
            featured
              ? "border-[#f15a45]/20 bg-gradient-to-b from-[#cd1c18] to-[#9b1313] shadow-[0_2px_7px_rgba(0,0,0,0.10)]"
              : "border-border bg-surface",
          )}
          style={featured ? onDark(0.78, 0.18) : undefined}
        >
          {featured && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-[radial-gradient(ellipse_at_top,rgba(255,255,255,.18),transparent_70%)]"
            />
          )}
          <div className="relative flex flex-1 flex-col">
            <h3 className="text-lg font-semibold tracking-tight text-foreground">{plan.name}</h3>
            <p className="mt-1 text-balance text-[13.5px] leading-relaxed text-muted-foreground lg:min-h-[4.125rem]">
              {plan.description}
            </p>
            <p className="mt-5 flex items-end gap-1.5">
              <span className="text-[32px] font-semibold leading-none tracking-tight text-foreground [text-shadow:0_1px_1px_rgba(0,0,0,0.18)]">
                {plan.price}
              </span>
              <span className="text-[13px] text-muted-foreground">{plan.priceNote}</span>
            </p>
            {plan.details && plan.details.length > 0 && (
              <ul className="mt-3 space-y-0.5 text-[12.5px] leading-relaxed text-muted-foreground">
                {plan.details.map((detail, i) => (
                  <li key={i}>{detail}</li>
                ))}
              </ul>
            )}
            <div className="mt-auto pt-5">
              <a href={plan.href} className={featured ? ON_COLOR : SECONDARY}>
                <span className="relative z-10 inline-flex items-center gap-2">{plan.button}</span>
                {featured && (
                  <>
                    <Arrow />
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 overflow-hidden rounded-xl"
                    >
                      <span className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/40 to-transparent" />
                    </span>
                  </>
                )}
              </a>
            </div>
          </div>
        </div>
        <div className="flex flex-1 flex-col px-6 pb-6 pt-5">
          <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
            {plan.name}
            {" includes"}
          </p>
          <FeatureList features={plan.features} className="mt-4 space-y-3" />
          {plan.plus && (
            <div className="mt-auto pt-10">
              <div aria-hidden="true" className="flex items-center gap-3">
                <span className="h-px flex-1 bg-border" />
                <span className="grid size-6 place-items-center rounded-full border border-border text-muted-foreground">
                  <svg
                    width="12"
                    height="12"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M12 5l0 14" />
                    <path d="M5 12l14 0" />
                  </svg>
                </span>
                <span className="h-px flex-1 bg-border" />
              </div>
              <p className="mt-6 flex items-start gap-2.5 text-[13px] font-medium leading-relaxed text-foreground">
                <svg
                  viewBox="0 0 18 18"
                  aria-hidden="true"
                  className="mt-px size-[18px] shrink-0 text-[#cd1c18]"
                >
                  <circle cx="9" cy="9" r="9" fill="currentColor" />
                  <path
                    d="M5.5 9.5 7.5 11.5 12.5 6.5"
                    fill="none"
                    stroke="white"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                {plan.plus}
              </p>
            </div>
          )}
          {plan.addOn && (
            <div className={plan.plus ? "pt-6" : "mt-auto pt-6"}>
              <p className="rounded-lg border border-border px-3 py-2 text-[13px] text-muted-foreground">
                <span className="font-medium text-foreground">Add-on:</span> {plan.addOn}
              </p>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}


function FeatureList({ features, className }: { features: PricingFeature[]; className: string }) {
  return (
    <ul className={className}>
      {features.map(({ icon, text }, i) => (
        <li
          key={i}
          className="flex items-start gap-2.5 text-[13px] font-medium leading-relaxed text-foreground/85"
        >
          <FeatureIcon name={icon} className="mt-px shrink-0 text-foreground/75" />
          {text}
        </li>
      ))}
    </ul>
  );
}

function Arrow() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="relative z-10 shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-safe:group-hover/wbtn:translate-x-0.5"
      aria-hidden="true"
    >
      <path d="M5 12l14 0" />
      <path d="M13 18l6 -6" />
      <path d="M13 6l6 6" />
    </svg>
  );
}

function FeatureIcon({ name, className }: { name: FeatureIconName; className?: string }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {FEATURE_ICONS[name].map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}
