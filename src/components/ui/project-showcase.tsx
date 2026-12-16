'use client'

import { useState, type CSSProperties, type ReactNode } from 'react'

export type ShowcaseProject = {
  title: string
  description: string
  image: string
  tags: string[]
  href: string
  kind?: string
  codeUrl?: string
  demoUrl?: string
}

const external = { target: '_blank', rel: 'noopener noreferrer' }
const pad = (n: number) => String(n).padStart(2, '0')

const paths = {
  globe: (
    <>
      <circle cx="12" cy="12" r="10" />
      <path d="M2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20" />
    </>
  ),
  code: <path d="m16 18 6-6-6-6M8 6l-6 6 6 6" />,
  play: <path d="M6 3l14 9-14 9V3z" />,
  arrow: <path d="M7 17 17 7M7 7h10v10" />,
  plus: <path d="M12 5v14M5 12h14" />,
}

function Icon({ children, className }: { children: ReactNode; className: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {children}
    </svg>
  )
}

function Action({
  href,
  glyph,
  text,
  label,
  primary,
}: {
  href: string
  glyph: keyof typeof paths
  text: string
  label: string
  primary?: boolean
}) {
  return (
    <a
      href={href}
      {...external}
      aria-label={label}
      className={`group/a inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-sm font-medium transition-colors ${
        primary
          ? 'border-(--showcase-accent) bg-(--showcase-accent) text-white hover:opacity-85'
          : 'border-border text-muted-foreground hover:text-foreground'
      }`}
    >
      <Icon className="size-3.5">{paths[glyph]}</Icon>
      {text}
      <Icon className="size-3.5 transition-transform group-hover/a:-translate-y-px group-hover/a:translate-x-px">
        {paths.arrow}
      </Icon>
    </a>
  )
}

// An editorial index of projects: one big row each. A row opens in place to
// show the whole screenshot, the details and the links. The first starts
// open, so it shows how it works at a glance.
export function ProjectShowcase({
  projects,
  accentColor = '#3b82f6',
}: {
  projects: ShowcaseProject[]
  accentColor?: string
}) {
  const [open, setOpen] = useState<number | null>(0)

  return (
    <ol
      className="border-b border-border"
      style={{ '--showcase-accent': accentColor } as CSSProperties}
    >
      {projects.map((project, i) => {
        const isOpen = open === i
        const panel = `showcase-${i}`
        return (
          <li key={project.title} className="border-t border-border">
            <h2>
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={panel}
                onClick={() => setOpen(isOpen ? null : i)}
                className="group flex w-full items-center gap-4 py-5 text-left outline-none focus-visible:bg-surface"
              >
                <span
                  className={`w-7 shrink-0 font-mono text-xs transition-colors ${
                    isOpen
                      ? 'text-(--showcase-accent)'
                      : 'text-muted-foreground group-hover:text-(--showcase-accent)'
                  }`}
                >
                  {pad(i + 1)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-mono text-2xl font-semibold tracking-tight transition-transform duration-300 ease-out group-hover:translate-x-1 motion-reduce:transform-none sm:text-3xl">
                    {project.title}
                  </span>
                  <span className="mt-1 block font-mono text-[11px] tracking-[0.16em] text-muted-foreground uppercase">
                    {project.kind && (
                      <>
                        {project.kind}
                        <span className="mx-2 opacity-40">/</span>
                      </>
                    )}
                    {project.tags.slice(0, 2).join(' · ')}
                  </span>
                </span>
                {/* A small preview, so each row shows what it opens. */}
                <span
                  className={`relative h-10 w-20 shrink-0 overflow-hidden rounded-md ring-1 ring-border transition-opacity duration-300 max-sm:hidden ${
                    isOpen ? 'opacity-0' : ''
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- plain img keeps it framework-free */}
                  <img
                    src={project.image}
                    alt=""
                    loading="lazy"
                    className="size-full object-cover object-top"
                  />
                </span>
                <Icon
                  className={`size-5 shrink-0 text-muted-foreground transition-transform duration-300 group-hover:text-foreground ${
                    isOpen ? 'rotate-45 text-foreground' : ''
                  }`}
                >
                  {paths.plus}
                </Icon>
              </button>
            </h2>

            {/* Grid rows 0fr -> 1fr animates the height to its content. */}
            <div
              id={panel}
              role="region"
              aria-label={project.title}
              className={`grid transition-[grid-template-rows,opacity] duration-500 ease-out motion-reduce:transition-none ${
                isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
              }`}
            >
              {/* Closed panels stay out of the tab order. */}
              <div className="overflow-hidden" inert={!isOpen}>
                <div className="grid gap-5 pb-8 sm:pl-11">
                  <a
                    href={project.href}
                    {...external}
                    tabIndex={-1}
                    aria-hidden="true"
                    className="block overflow-hidden rounded-xl ring-1 ring-border"
                  >
                    {/* The whole screenshot at its own ratio: nothing cropped. */}
                    {/* eslint-disable-next-line @next/next/no-img-element -- plain img keeps it framework-free */}
                    <img
                      src={project.image}
                      alt={`Screenshot of ${project.title}`}
                      loading="lazy"
                      className="block h-auto w-full transition-transform duration-700 ease-out hover:scale-[1.02] motion-reduce:transform-none"
                    />
                  </a>
                  <p className="leading-relaxed text-muted-foreground">
                    {project.description}
                  </p>
                  <ul className="flex flex-wrap gap-1.5 font-mono text-[11px]">
                    {project.tags.map((t) => (
                      <li
                        key={t}
                        className="rounded border border-border px-1.5 py-0.5 text-foreground/80"
                      >
                        {t}
                      </li>
                    ))}
                  </ul>
                  <div className="flex flex-wrap gap-2">
                    <Action
                      href={project.href}
                      glyph="globe"
                      text="Live site"
                      label={`${project.title} live site`}
                      primary
                    />
                    {project.codeUrl && (
                      <Action
                        href={project.codeUrl}
                        glyph="code"
                        text="Source code"
                        label={`${project.title} source code`}
                      />
                    )}
                    {project.demoUrl && (
                      <Action
                        href={project.demoUrl}
                        glyph="play"
                        text="Watch demo"
                        label={`${project.title} demo video`}
                      />
                    )}
                  </div>
                </div>
              </div>
            </div>
          </li>
        )
      })}
    </ol>
  )
}
