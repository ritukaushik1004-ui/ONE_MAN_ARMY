import { useMemo } from "react";
import { useWorkspace } from "@/components/workspace/WorkspaceProvider";
import { useCrm } from "@/components/crm/CrmProvider";
import { Card } from "@/components/ui/card";
import { ArrowUpRight, Loader2 } from "lucide-react";

export function CommandCenter() {
  const { profile } = useWorkspace();
  const { cards, loading, error } = useCrm();

  const tiles = useMemo(() => {
    const cols = profile.pipelineColumns;
    const first = cols[0];
    const last = cols[cols.length - 1];
    const inFirst = cards.filter((c) => c.columnId === first.id).length;
    const inLast = cards.filter((c) => c.columnId === last.id).length;

    
    return [
      { key: "total", label: profile.metrics[0].label, value: cards.length, sub: `live in ${profile.shortName} workspace`, icon: profile.metrics[0].icon },
      { key: "first", label: profile.metrics[1].label, value: inFirst, sub: `${first.label} stage`, icon: profile.metrics[1].icon },
      { key: "last", label: profile.metrics[2].label, value: inLast, sub: `${last.label} stage`, icon: profile.metrics[2].icon },
    ];
  }, [cards, profile]);

  return (
    <section className="space-y-6">
      <div className="flex items-end justify-between gap-4">
        <div>
          <div className="text-[11px] uppercase tracking-[0.22em] text-muted-foreground">
            Command Center
          </div>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight">
            {profile.name}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">{profile.tagline}</p>
        </div>
        <div className="hidden items-center gap-2 rounded-full border border-border/60 bg-surface-2 px-3 py-1.5 text-xs text-muted-foreground md:flex">
          <span className={`h-1.5 w-1.5 rounded-full ${error ? "bg-destructive" : "bg-accent-dynamic"}`} />
          {error ? `DB error · ${error}` : loading ? "Syncing…" : `Live · ${cards.length} record${cards.length === 1 ? "" : "s"}`}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {tiles.map((m) => {
          const Icon = m.icon;
          return (
            <Card
              key={m.key}
              className="group relative overflow-hidden border-border/60 bg-card p-6 transition hover:border-accent-dynamic/50"
            >
              <div className="flex items-start justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent-soft">
                  <Icon className="h-5 w-5 text-accent-dynamic" />
                </div>
                <ArrowUpRight className="h-4 w-4 text-muted-foreground transition group-hover:text-accent-dynamic" />
              </div>
              <div className="mt-6">
                <div className="text-xs uppercase tracking-[0.16em] text-muted-foreground">
                  {m.label}
                </div>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="font-display text-4xl font-semibold tracking-tight">
                    {loading ? <Loader2 className="h-7 w-7 animate-spin text-muted-foreground" /> : m.value}
                  </span>
                </div>
                <div className="mt-2 text-xs text-muted-foreground">{m.sub}</div>
              </div>
            </Card>
          );
        })}
      </div>
    </section>
  );
}
