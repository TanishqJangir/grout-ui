import type { DocProp } from "@/features/component-library/lib/component-source";
import { Heading } from "./heading";

export function PropsTable({ name, props }: { name: string; props: DocProp[] }) {
  if (!props.length)
    return (
      <div>
        <Heading>Props</Heading>
        <p className="text-[13px] text-muted-foreground">{name} takes no props.</p>
      </div>
    );
  return (
    <div>
      <Heading>Props</Heading>
      <p className="mb-4 text-[13px] text-muted-foreground">{name} props</p>
      <div className="overflow-hidden rounded-lg border border-border">
        <table className="w-full table-fixed border-collapse text-left">
          <colgroup>
            <col className="w-[33%]" />
            <col className="w-[37%]" />
            <col />
          </colgroup>
          <thead className="bg-surface">
            <tr className="text-xs text-muted-foreground">
              <th scope="col" className="py-2 pr-3 pl-3.5 font-medium">Prop</th>
              <th scope="col" className="py-2 pr-3 font-medium">Type</th>
              <th scope="col" className="py-2 pr-3.5 font-medium">Default</th>
            </tr>
          </thead>
          {props.map((prop) => (
            <tbody key={prop.name} className="border-t border-border align-top">
              <tr>
                <th scope="row" className="pt-3 pr-3 pl-3.5 font-mono text-[12.5px] leading-5 font-medium break-words">
                  {prop.name}
                </th>
                <td className="pt-3 pr-3 font-mono text-[12px] leading-5 break-words text-[#005cc5] dark:text-[#79b8ff]">
                  {/* Union members stay whole; lines break only before a pipe. */}
                  {prop.type.split(" | ").map((part, i) => (
                    <span key={i} className="whitespace-nowrap">
                      {i > 0 && " "}
                      {i > 0 && <span className="text-muted-foreground">| </span>}
                      {part}
                    </span>
                  ))}
                </td>
                <td className="pt-3 pr-3.5 leading-5 break-words">
                  {prop.required ? (
                    <span className="inline-flex rounded-full bg-amber-500/10 px-1.5 text-[10.5px] leading-[18px] font-medium text-amber-700 ring-1 ring-amber-600/20 ring-inset dark:text-amber-400">
                      Required
                    </span>
                  ) : prop.fallback === undefined ? (
                    <span aria-label="No default" className="text-muted-foreground">—</span>
                  ) : (
                    <code className="rounded border border-border bg-surface px-1 py-px font-mono text-[11.5px] [box-decoration-break:clone] text-[#032f62] dark:text-[#9ecbff]">
                      {prop.fallback}
                    </code>
                  )}
                </td>
              </tr>
              <tr>
                <td colSpan={3} className="px-3.5 pt-1.5 pb-3.5 text-[13px]/5.5 text-pretty text-muted-foreground">
                  {prop.about}
                </td>
              </tr>
            </tbody>
          ))}
        </table>
      </div>
    </div>
  );
}
