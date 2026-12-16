import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Metadata } from "next";
import { AsciiFlowTrail } from "@/components/ui/ascii-flow-trail";
import { CodeBlock } from "../code-block";
import { components } from "../data";
import { PageHeader } from "../page-header";
import { Toc } from "../toc";

const description =
  "A trail of dithered ASCII glyphs that follows the cursor.";

export const metadata: Metadata = {
  title: "ASCII Flow Trail - Grout UI",
  description,
};

const toc = [
  { name: "Installation", href: "#installation" },
  { name: "Usage", href: "#usage" },
  { name: "Props", href: "#props" },
];

const demo = `import { AsciiFlowTrail } from "@/components/ui/ascii-flow-trail";

export default function Demo() {
  return <AsciiFlowTrail />;
}`;

const usage = `<AsciiFlowTrail
  glyphSet={2}
  tint="#3b82f6"
  trackMouse={40}
  className="h-96"
/>`;

const props = [
  {
    name: "glyphSet",
    type: "0 | 1 | 2 | 3 | 4",
    fallback: "3",
    about: "Glyphs and dithering: halftone dots, halftone square, Bayer, Floyd-Steinberg, Atkinson.",
  },
  {
    name: "scale",
    type: "number",
    fallback: "24",
    about: "Glyph size, 0 to 100. Never smaller than 6px.",
  },
  {
    name: "gamma",
    type: "number",
    fallback: "0",
    about: "Brightness curve, -1 to 1.",
  },
  {
    name: "opacity",
    type: "number",
    fallback: "100",
    about: "Overall visibility, 0 to 100.",
  },
  {
    name: "monochrome",
    type: "boolean",
    fallback: "true",
    about: "Draw in the tint only. When false, colorMix blends white with the tint.",
  },
  {
    name: "invertOrder",
    type: "boolean",
    fallback: "true",
    about: "Reverse the glyph ramp.",
  },
  {
    name: "blendMode",
    type: "\"Normal\" | \"Add\" | \"Screen\" | \"Multiply\" | \"Difference\"",
    fallback: "\"Normal\"",
    about: "How the glyphs blend with each other.",
  },
  {
    name: "radius",
    type: "number",
    fallback: "20",
    about: "Brush size, 0 to 100.",
  },
  {
    name: "strength",
    type: "number",
    fallback: "82",
    about: "Brush strength, 0 to 100.",
  },
  {
    name: "turbulence",
    type: "number",
    fallback: "100",
    about: "Wobble in the trail, 0 to 100.",
  },
  {
    name: "tint",
    type: "string",
    fallback: "text color",
    about: "Any CSS color for the trail.",
  },
  {
    name: "colorMix",
    type: "number",
    fallback: "100",
    about: "Blend between white and the tint when monochrome is false.",
  },
  {
    name: "tail",
    type: "number",
    fallback: "100",
    about: "Trail length, 0 to 100.",
  },
  {
    name: "trailBlend",
    type: "\"Normal\" | \"Add\" | \"Screen\" | \"Multiply\" | \"Difference\"",
    fallback: "\"Screen\"",
    about: "How points along the trail combine.",
  },
  {
    name: "trackMouse",
    type: "number",
    fallback: "100",
    about: "How closely the trail follows the cursor. Lower values move on their own.",
  },
  {
    name: "momentum",
    type: "number",
    fallback: "42",
    about: "Smoothness of the trail movement, 0 to 100.",
  },
  {
    name: "className",
    type: "string",
    fallback: "\"\"",
    about: "Extra classes. Height sets the size; the default is h-75.",
  },
];

const h2 = "mt-12 scroll-mt-24 text-[18.75px]/[26.25px] font-semibold";

export default function AsciiFlowTrailPage() {
  // Read from disk so the code shown here is always the code that runs.
  const source = readFileSync(
    join(process.cwd(), "src/components/ui/ascii-flow-trail.tsx"),
    "utf8",
  );
  const steps = [
    {
      title: "Check that your project uses React and Tailwind CSS v4.",
      body: (
        <p className="text-muted-foreground">
          There are no other packages to install.
        </p>
      ),
    },
    {
      title: "Create this file and paste the code into it.",
      body: (
        <CodeBlock
          title="components/ui/ascii-flow-trail.tsx"
          code={source}
          collapsed="file"
        />
      ),
    },
    {
      title: "Import it where you need it, and match the path to your project.",
      body: <CodeBlock title="demo.tsx" code={demo} />,
    },
  ];

  return (
    <>
      <main className="min-w-0 flex-1 px-4 pt-6 pb-20 text-[15px]/[26.25px] lg:pt-12">
        <div className="mx-auto max-w-160">
          <PageHeader
            title="ASCII Flow Trail"
            description={description}
            previous={components[1]}
            next={components[3]}
          />

          <div className="mt-8 overflow-hidden rounded-[18px] border border-border">
            <AsciiFlowTrail className="cursor-crosshair" />
            <CodeBlock
              code={demo}
              collapsed="preview"
              className="border-t border-border"
            />
          </div>

          <h2 id="installation" className={h2}>
            Installation
          </h2>
          <div className="group">
            <fieldset className="mt-5 flex gap-6 text-base font-medium">
              <legend className="sr-only">Installation method</legend>
              {["Command", "Manual"].map((method) => (
                <label
                  key={method}
                  className="cursor-pointer border-b-2 border-transparent pb-1 text-muted-foreground has-checked:border-foreground has-checked:text-foreground has-focus-visible:outline-2 has-focus-visible:outline-offset-4"
                >
                  <input
                    type="radio"
                    name="install-method"
                    value={method}
                    defaultChecked={method === "Manual"}
                    className="sr-only"
                  />
                  {method}
                </label>
              ))}
            </fieldset>

            <p className="mt-6 hidden rounded-[18px] bg-surface p-6 text-muted-foreground group-has-[[value=Command]:checked]:block">
              Coming soon. Use the manual steps for now.
            </p>

            <ol className="mt-6 hidden group-has-[[value=Manual]:checked]:block">
              {steps.map((step, index) => (
                <li
                  key={step.title}
                  className="relative pb-8 pl-12 before:absolute before:top-9 before:bottom-1 before:left-4 before:w-px before:bg-border last:pb-0"
                >
                  <span
                    aria-hidden
                    className="absolute top-0 left-0.5 flex size-7 items-center justify-center rounded-full bg-muted text-sm font-medium"
                  >
                    {index + 1}
                  </span>
                  <h3 className="mb-4">{step.title}</h3>
                  {step.body}
                </li>
              ))}
            </ol>
          </div>

          <h2 id="usage" className={h2}>
            Usage
          </h2>
          <p className="mt-4 mb-6">
            Move the cursor over the canvas to draw. Without a tint the trail uses
            the text color, so it follows your theme. Lower trackMouse to let the
            trail wander on its own.
          </p>
          <CodeBlock code={usage} />

          <h2 id="props" className={h2}>
            Props
          </h2>
          <div className="mt-6 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-border">
                  {["Prop", "Type", "Default", "Description"].map((name) => (
                    <th key={name} className="py-2 pr-4 font-medium">
                      {name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {props.map((prop) => (
                  <tr
                    key={prop.name}
                    className="border-b border-border align-top"
                  >
                    <td className="py-2 pr-4 font-mono">{prop.name}</td>
                    <td className="py-2 pr-4 font-mono text-muted-foreground">
                      {prop.type}
                    </td>
                    <td className="py-2 pr-4 font-mono text-muted-foreground">
                      {prop.fallback}
                    </td>
                    <td className="py-2 text-muted-foreground">{prop.about}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </main>

      <Toc items={toc} />
    </>
  );
}
