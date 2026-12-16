// A pulsing dot, "Live" and how to interact, above anything rendered live.
export function LiveStatus({ hint }: { hint: string }) {
  return (
    <p className="flex min-w-0 items-center gap-2 text-xs text-muted-foreground">
      <span className="relative flex size-1.5 shrink-0">
        <span className="absolute inset-0 animate-ping rounded-full bg-emerald-500/60 motion-reduce:hidden" />
        <span className="relative size-1.5 rounded-full bg-emerald-500" />
      </span>
      <span className="truncate">
        <span className="font-medium text-foreground">Live</span>
        <span className="max-sm:hidden"> · {hint}</span>
      </span>
    </p>
  );
}
