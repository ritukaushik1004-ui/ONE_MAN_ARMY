import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { useWorkspace } from "@/components/workspace/WorkspaceProvider";
import { useCrm } from "./CrmProvider";
import { isStale, tagColor, waLink, type CrmCard } from "./useCrmCards";
import {
  MessageCircle,
  Pencil,
  ClipboardList,
  Copy,
  Trash2,
  Search,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

type Props = { onEdit: (c: CrmCard) => void };

const NOTE_KEYS = ["client_notes", "service_scope", "core_life_blocker", "notes"];
const SKIP_META_KEYS = new Set([
  "client_name",
  "client_email",
  "client_phone",
  "phone",
  "contact_phone",
  "email",
  "contact_email",
]);

type SortKey = "client" | "stage" | "tags" | "lastContact";
type SortDir = "asc" | "desc";

function outreachSummary(c: CrmCard): string {
  for (const k of NOTE_KEYS) {
    const v = c.fields[k];
    if (v && v.trim()) return v;
  }
  const lines = Object.entries(c.fields)
    .filter(([k, v]) => v && !SKIP_META_KEYS.has(k))
    .map(([k, v]) => `${k.replace(/_/g, " ")}: ${v}`);
  return lines.join("\n") || "No outreach notes captured yet.";
}

function searchPlaceholder(workspaceType: string): string {
  switch (workspaceType) {
    case "therapist":
      return "🔍 Search patients, ailments, history, or tags...";
    case "service_provider":
      return "🔍 Search clients, projects, deliverables, or tags...";
    case "coach_consultant":
      return "🔍 Search executives, business metrics, goals, or tags...";
    default:
      return "🔍 Search records or tags...";
  }
}

export function DataTableView({ onEdit }: Props) {
  const { cards, touchCard, deleteCard } = useCrm();
  const { profile } = useWorkspace();
  const [outreach, setOutreach] = useState<CrmCard | null>(null);
  const [search, setSearch] = useState("");
  const [sortKey, setSortKey] = useState<SortKey | null>(null);
  const [sortDir, setSortDir] = useState<SortDir>("asc");

  const stageLabel = (id: string) =>
    profile.pipelineColumns.find((c) => c.id === id)?.label ?? id;

  const onWhatsApp = (c: CrmCard) => {
    if (!c.clientPhone) return;
    window.open(waLink(c.clientPhone, c.clientName), "_blank", "noopener,noreferrer");
    void touchCard(c.id);
  };

  const copySummary = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success("Copied outreach to clipboard");
    } catch {
      toast.error("Could not copy");
    }
  };

  const onDelete = async (c: CrmCard) => {
    if (!window.confirm(`Delete record for ${c.clientName}? This cannot be undone.`)) return;
    try {
      await deleteCard(c.id);
      toast.success("Record deleted");
    } catch (e) {
      toast.error("Delete failed", { description: e instanceof Error ? e.message : undefined });
    }
  };

  const toggleSort = (k: SortKey) => {
    if (sortKey === k) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(k);
      setSortDir("asc");
    }
  };

  const visibleCards = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = q
      ? cards.filter((c) => {
          const hay = [
            c.clientName,
            c.clientEmail ?? "",
            c.clientPhone ?? "",
            stageLabel(c.columnId),
            c.tags.join(" "),
            ...Object.values(c.fields),
          ]
            .join(" ")
            .toLowerCase();
          return hay.includes(q);
        })
      : cards.slice();

    if (sortKey) {
      const dir = sortDir === "asc" ? 1 : -1;
      filtered.sort((a, b) => {
        switch (sortKey) {
          case "client":
            return a.clientName.localeCompare(b.clientName) * dir;
          case "stage":
            return stageLabel(a.columnId).localeCompare(stageLabel(b.columnId)) * dir;
          case "tags": {
            const at = (a.tags[0] ?? "~").toLowerCase();
            const bt = (b.tags[0] ?? "~").toLowerCase();
            return at.localeCompare(bt) * dir;
          }
          case "lastContact": {
            // Oldest / not-contacted float to top when asc
            const at = a.lastContactedAt ? new Date(a.lastContactedAt).getTime() : 0;
            const bt = b.lastContactedAt ? new Date(b.lastContactedAt).getTime() : 0;
            return (at - bt) * dir;
          }
        }
      });
    }
    return filtered;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cards, search, sortKey, sortDir, profile.pipelineColumns]);

  const SortIndicator = ({ k }: { k: SortKey }) =>
    sortKey === k ? (
      sortDir === "asc" ? (
        <ArrowUp className="ml-1 inline h-3 w-3" />
      ) : (
        <ArrowDown className="ml-1 inline h-3 w-3" />
      )
    ) : null;

  const SortableTh = ({ k, children }: { k: SortKey; children: React.ReactNode }) => (
    <th className="px-3 py-2.5 text-left font-medium">
      <button
        type="button"
        onClick={() => toggleSort(k)}
        className={cn(
          "inline-flex items-center gap-0.5 uppercase tracking-wider hover:text-foreground",
          sortKey === k && "text-foreground",
        )}
      >
        {children}
        <SortIndicator k={k} />
      </button>
    </th>
  );

  return (
    <>
      <div className="mb-3 relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={searchPlaceholder(profile.workspaceType)}
          className="h-9 pl-8 text-sm"
        />
      </div>
      <div className="overflow-auto rounded-xl border border-border/60 bg-surface/40">
        <table className="w-full min-w-[960px] text-sm">
          <thead className="sticky top-0 bg-card text-[11px] uppercase tracking-wider text-muted-foreground">
            <tr className="border-b border-border/50">
              <SortableTh k="client">Client</SortableTh>
              <th className="px-3 py-2.5 text-left font-medium">Email</th>
              <th className="px-3 py-2.5 text-left font-medium">Phone</th>
              <SortableTh k="stage">Stage</SortableTh>
              <SortableTh k="tags">Tags</SortableTh>
              <SortableTh k="lastContact">Last Contact</SortableTh>
              <th className="px-4 py-2.5 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {visibleCards.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center text-muted-foreground">
                  {cards.length === 0 ? "No records yet." : "No records match your search."}
                </td>
              </tr>
            ) : (
              visibleCards.map((c) => {
                const stale = isStale(c.lastContactedAt);
                const company = c.fields.company_name;
                return (
                  <tr key={c.id} className="border-b border-border/40 hover:bg-surface-2/40">
                    <td className="px-4 py-2.5">
                      <div className="font-medium text-foreground">{c.clientName}</div>
                      {company && (
                        <div className="text-[11px] text-muted-foreground">{company}</div>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-muted-foreground">{c.clientEmail ?? "—"}</td>
                    <td className="px-3 py-2.5">
                      {c.clientPhone ? (
                        <div className="flex items-center gap-1.5">
                          <span className="text-muted-foreground">{c.clientPhone}</span>
                          <button
                            type="button"
                            onClick={() => onWhatsApp(c)}
                            className="inline-flex h-6 w-6 items-center justify-center rounded-md text-emerald-400 hover:bg-emerald-500/10"
                            aria-label="Open in WhatsApp and mark contacted"
                            title="Open in WhatsApp (marks as contacted now)"
                          >
                            <MessageCircle className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="px-3 py-2.5">
                      <span className="inline-flex items-center rounded-md bg-surface-2 px-2 py-0.5 text-[11px] font-medium text-foreground/80 ring-1 ring-inset ring-border/60">
                        {stageLabel(c.columnId)}
                      </span>
                    </td>
                    <td className="px-3 py-2.5">
                      {c.tags.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {c.tags.map((t) => (
                            <button
                              key={t}
                              type="button"
                              onClick={() => setSearch(t)}
                              title={`Filter by "${t}"`}
                              className={cn(
                                "rounded-md px-1.5 py-0.5 text-[10px] font-medium ring-1 ring-inset transition hover:brightness-125",
                                tagColor(t),
                              )}
                            >
                              {t}
                            </button>
                          ))}
                        </div>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="px-3 py-2.5">
                      {(() => {
                        const raw = c.lastContactedAt;
                        if (!raw || (typeof raw === "string" && raw.trim() === "")) {
                          return (
                            <span className="inline-flex items-center rounded-md bg-muted/40 px-2 py-0.5 text-[11px] font-medium text-muted-foreground ring-1 ring-inset ring-border/60">
                              Not Contacted
                            </span>
                          );
                        }
                        const ts = new Date(raw).getTime();
                        if (!Number.isFinite(ts)) {
                          return (
                            <span className="inline-flex items-center rounded-md bg-muted/40 px-2 py-0.5 text-[11px] font-medium text-muted-foreground ring-1 ring-inset ring-border/60">
                              Not Contacted
                            </span>
                          );
                        }
                        const hours = (Date.now() - ts) / 3_600_000;
                        if (hours < 24) {
                          return (
                            <span className="inline-flex items-center rounded-md bg-emerald-500/15 px-2 py-0.5 text-[11px] font-medium text-emerald-300 ring-1 ring-inset ring-emerald-400/30">
                              Just Now
                            </span>
                          );
                        }
                        const days = Math.floor(hours / 24);
                        const label = days >= 14 ? `${Math.floor(days / 7)}w ago` : `${days}d ago`;
                        return (
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className={cn("text-xs", stale ? "text-amber-300" : "text-muted-foreground")}>
                              {label}
                            </span>
                            {stale && (
                              <span className="inline-flex items-center rounded-md bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-medium text-amber-300 ring-1 ring-inset ring-amber-400/30">
                                ⚠️ Nudge: Stale Lead
                              </span>
                            )}
                          </div>
                        );
                      })()}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setOutreach(c)}
                          className="h-7 px-2 text-[11px]"
                          title="View AI Outreach"
                        >
                          <ClipboardList className="mr-1 h-3 w-3" /> Outreach
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => onEdit(c)}
                          className="h-7 px-2 text-[11px]"
                        >
                          <Pencil className="mr-1 h-3 w-3" /> Edit
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => onDelete(c)}
                          className="h-7 px-2 text-[11px] text-rose-300 hover:bg-rose-500/10 hover:text-rose-200"
                          title="Delete record"
                        >
                          <Trash2 className="mr-1 h-3 w-3" /> Delete
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <Dialog open={outreach !== null} onOpenChange={(o) => !o && setOutreach(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>AI Outreach Preview</DialogTitle>
            <DialogDescription>
              {outreach?.clientName}
              {outreach?.fields.company_name ? ` · ${outreach.fields.company_name}` : ""}
            </DialogDescription>
          </DialogHeader>
          <pre className="max-h-[50vh] overflow-auto whitespace-pre-wrap rounded-md border border-border/60 bg-surface-2 p-3 text-xs leading-relaxed text-foreground/90">
{outreach ? outreachSummary(outreach) : ""}
          </pre>
          <div className="flex justify-end gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => outreach && copySummary(outreachSummary(outreach))}
            >
              <Copy className="mr-1.5 h-3.5 w-3.5" /> Copy
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
