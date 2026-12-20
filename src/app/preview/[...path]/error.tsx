"use client";

export default function PreviewError({ reset }: { reset: () => void }) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-3 p-6 text-center">
      <p className="text-sm font-medium">This preview failed to render.</p>
      <p className="text-[13px] text-muted-foreground">
        Check the console for the error, then try again.
      </p>
      <button
        type="button"
        onClick={reset}
        className="mt-1 h-8 rounded-md border border-border px-3 text-[13px] font-medium hover:bg-accent"
      >
        Try again
      </button>
    </main>
  );
}
