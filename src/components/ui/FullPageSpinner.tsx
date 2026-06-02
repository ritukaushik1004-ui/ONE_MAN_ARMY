import { Loader2 } from "lucide-react";

export function FullPageSpinner({ label = "Initializing workspace…" }: { label?: string }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background text-foreground">
      <div className="relative h-10 w-10">
        <span className="absolute inset-0 animate-ping rounded-full bg-accent-dynamic/30" />
        <Loader2 className="relative h-10 w-10 animate-spin text-accent-dynamic" strokeWidth={1.5} />
      </div>
      <div className="text-[11px] uppercase tracking-[0.28em] text-muted-foreground">{label}</div>
    </div>
  );
}
