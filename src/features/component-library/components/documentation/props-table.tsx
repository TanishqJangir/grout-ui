import type { DocProp } from "@/features/component-library/lib/component-source";

export function PropsTable({ name, props }: { name: string; props: DocProp[] }) {
  if (!props.length) return <p className="text-sm/6 text-muted-foreground">{name} takes no props.</p>;
  return (
    <ul className="-mt-5 divide-y divide-border">
      {props.map((prop) => (
        <li key={prop.name} className="py-5 text-sm/6">
          <div className="flex items-baseline justify-between gap-4">
            <h3 className="min-w-0 font-mono font-medium break-words">{prop.name}</h3>
            {prop.required && <span className="text-[13px] text-amber-700 dark:text-amber-400">Required</span>}
          </div>
          <p className="mt-1 text-pretty text-muted-foreground">{prop.about}</p>
          <dl className="mt-2 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 text-[13px]/6">
            <dt className="text-muted-foreground">Type</dt>
            <dd className="font-mono text-[12.5px]/6 break-words text-[#005cc5] dark:text-[#79b8ff]">{prop.type}</dd>
            {prop.fallback !== undefined && (
              <>
                <dt className="text-muted-foreground">Default</dt>
                <dd className="font-mono text-[12.5px]/6 break-words">{prop.fallback}</dd>
              </>
            )}
          </dl>
        </li>
      ))}
    </ul>
  );
}
