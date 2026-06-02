import { useMemo, useState } from "react";
import { Search, MessageCircle, ChevronLeft, ChevronRight, Database } from "lucide-react";

import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useWorkspace } from "@/components/workspace/WorkspaceProvider";
import { useCrm } from "./CrmProvider";
import { tagColor, waLink, type CrmCard } from "./useCrmCards";

const PAGE_SIZE = 6;
const ALL = "__all__";

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const s = Math.max(1, Math.floor(diff / 1000));
  if (s < 60) return `${s}s ago`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 30) return `${d}d ago`;
  const mo = Math.floor(d / 30);
  if (mo < 12) return `${mo}mo ago`;
  return `${Math.floor(mo / 12)}y ago`;
}

function labelize(key: string) {
  return key.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export function SavedRecordsPanel() {
  const { profile } = useWorkspace();
  const { cards, loading, error } = useCrm();

  const [query, setQuery] = useState("");
  const [stage, setStage] = useState<string>(ALL);
  const [page, setPage] = useState(1);
  const [active, setActive] = useState<CrmCard | null>(null);

  const stageLabel = (id: string) =>
    profile.pipelineColumns.find((c) => c.id === id)?.label ?? id;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return cards.filter((c) => {
      if (stage !== ALL && c.columnId !== stage) return false;
      if (!q) return true;
      const hay = [
        c.clientName,
        c.clientEmail ?? "",
        c.clientPhone ?? "",
        ...Object.values(c.fields),
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [cards, query, stage]);

  // Reset pagination on filter change
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageCards = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const onQuery = (v: string) => {
    setQuery(v);
    setPage(1);
  };
  const onStage = (v: string) => {
    setStage(v);
    setPage(1);
  };

  return (
    <Card className="border-border/60 bg-card p-5">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
          <Database className="h-3.5 w-3.5 text-accent-dynamic" /> Saved Records
        </div>
        <div className="ml-auto text-xs text-muted-foreground">
          {filtered.length} of {cards.length}
        </div>
      </div>

      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => onQuery(e.target.value)}
            placeholder={
              profile.workspaceType === "therapist"
                ? "🔍 Search patients, ailments, history, or tags..."
                : profile.workspaceType === "service_provider"
                  ? "🔍 Search clients, projects, deliverables, or tags..."
                  : profile.workspaceType === "coach_consultant"
                    ? "🔍 Search executives, business metrics, goals, or tags..."
                    : "🔍 Search records or tags..."
            }
            className="h-9 pl-8 text-sm"
          />
        </div>
        <Select value={stage} onValueChange={onStage}>
          <SelectTrigger className="h-9 w-full text-sm sm:w-48">
            <SelectValue placeholder="All stages" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>All stages</SelectItem>
            {profile.pipelineColumns.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {error ? (
        <div className="mt-4 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          DB error · {error}
        </div>
      ) : loading ? (
        <div className="mt-4 rounded-lg border border-border/60 bg-surface/50 px-3 py-4 text-sm text-muted-foreground">
          Loading saved records…
        </div>
      ) : filtered.length === 0 ? (
        <div className="mt-4 rounded-lg border border-dashed border-border/60 px-3 py-10 text-center text-sm text-muted-foreground">
          {cards.length === 0
            ? "No saved records yet. Submit the intake form to create the first row."
            : "No records match your filters."}
        </div>
      ) : (
        <>
          <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {pageCards.map((card) => (
              <button
                key={card.id}
                type="button"
                onClick={() => setActive(card)}
                className="group flex flex-col gap-2 rounded-lg border border-border/60 bg-surface/40 p-3 text-left transition hover:-translate-y-0.5 hover:border-accent-dynamic/50 hover:bg-surface/70 hover:shadow-sm focus:outline-none focus:ring-2 focus:ring-accent-dynamic/40"
              >
                <div className="truncate font-semibold text-foreground">
                  {card.clientName}
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-md bg-accent-soft px-2 py-0.5 text-[11px] font-medium text-accent-dynamic">
                    {stageLabel(card.columnId)}
                  </span>
                  <span className="text-[11px] text-muted-foreground">
                    {timeAgo(card.createdAt)}
                  </span>
                </div>
              </button>
            ))}
          </div>

          <div className="mt-4 flex items-center justify-between gap-2">
            <Button
              variant="outline"
              size="sm"
              className="h-8 gap-1"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={safePage <= 1}
            >
              <ChevronLeft className="h-3.5 w-3.5" /> Previous
            </Button>
            <span className="text-xs text-muted-foreground">
              Page {safePage} of {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              className="h-8 gap-1"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={safePage >= totalPages}
            >
              Next <ChevronRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </>
      )}

      <Sheet open={active !== null} onOpenChange={(o) => !o && setActive(null)}>
        <SheetContent side="right" className="w-full max-w-md overflow-y-auto sm:max-w-md">
          {active && (
            <>
              <SheetHeader className="space-y-2 text-left">
                <SheetTitle className="font-display text-xl">
                  {active.clientName}
                </SheetTitle>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md bg-accent-soft px-2 py-0.5 text-[11px] font-medium text-accent-dynamic">
                    {stageLabel(active.columnId)}
                  </span>
                  <span className="text-[11px] text-muted-foreground">
                    Added {timeAgo(active.createdAt)}
                  </span>
                </div>
              </SheetHeader>

              <DetailSection title="Contact">
                <DetailRow label="Email" value={active.clientEmail} />
                <DetailRow
                  label="Phone"
                  value={active.clientPhone}
                  trailing={
                    active.clientPhone ? (
                      <a
                        href={waLink(active.clientPhone, active.clientName)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex h-6 w-6 items-center justify-center rounded-md text-emerald-400 hover:bg-emerald-500/10"
                        title="Open in WhatsApp"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                      </a>
                    ) : null
                  }
                />
              </DetailSection>

              <DetailSection title="Business">
                <DetailRow label="Company Name" value={active.fields.company_name} />
                <DetailRow
                  label="Target Automation Goal"
                  value={active.fields.target_automation_goal}
                />
                <DetailRow
                  label="SME Infrastructure Stack"
                  value={active.fields.sme_infrastructure_stack}
                />
                {Object.entries(active.fields)
                  .filter(
                    ([k]) =>
                      ![
                        "company_name",
                        "target_automation_goal",
                        "sme_infrastructure_stack",
                        "client_name",
                        "client_email",
                        "client_phone",
                      ].includes(k),
                  )
                  .map(([k, v]) => (
                    <DetailRow key={k} label={labelize(k)} value={v} />
                  ))}
              </DetailSection>

              <DetailSection title="Meta">
                <DetailRow label="Business Profile" value={active.businessProfile} />
                <DetailRow
                  label="Created"
                  value={new Date(active.createdAt).toLocaleString()}
                />
                <DetailRow
                  label="Last Contacted"
                  value={active.lastContactedAt ? `${new Date(active.lastContactedAt).toLocaleString()} (${timeAgo(active.lastContactedAt)})` : "Not Contacted"}
                />
                {active.tags.length > 0 && (
                  <div className="grid gap-1 text-xs sm:grid-cols-[140px_1fr]">
                    <span className="text-muted-foreground">Tags</span>
                    <div className="flex flex-wrap gap-1">
                      {active.tags.map((t) => (
                        <span
                          key={t}
                          className={`rounded-md px-2 py-0.5 text-[11px] ring-1 ${tagColor(t)}`}
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </DetailSection>
            </>
          )}
        </SheetContent>
      </Sheet>
    </Card>
  );
}

function DetailSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mt-5">
      <div className="mb-2 text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
        {title}
      </div>
      <div className="space-y-2 rounded-lg border border-border/60 bg-surface/40 p-3">
        {children}
      </div>
    </div>
  );
}

function DetailRow({
  label,
  value,
  trailing,
}: {
  label: string;
  value?: string | null;
  trailing?: React.ReactNode;
}) {
  return (
    <div className="grid items-center gap-1 text-xs sm:grid-cols-[140px_1fr_auto]">
      <span className="text-muted-foreground">{label}</span>
      <span className="min-w-0 truncate text-foreground/90">{value || "—"}</span>
      {trailing ?? <span />}
    </div>
  );
}
