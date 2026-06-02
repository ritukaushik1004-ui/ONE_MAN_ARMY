import { useState } from "react";
import { Button } from "@/components/ui/button";
import { KanbanSquare, Table as TableIcon, Download } from "lucide-react";
import { cn } from "@/lib/utils";
import { useCrm } from "./CrmProvider";
import { useWorkspace } from "@/components/workspace/WorkspaceProvider";
import { KanbanBoard } from "./KanbanBoard";
import { DataTableView } from "./DataTableView";
import { EditClientDialog } from "./EditClientDialog";
import type { CrmCard } from "./useCrmCards";
import { downloadCsv, toCsv } from "@/lib/csv";

type Mode = "board" | "table";

export function CrmPipeline() {
  const [mode, setMode] = useState<Mode>("board");
  const [editing, setEditing] = useState<CrmCard | null>(null);
  const { cards } = useCrm();
  const { profile } = useWorkspace();

  const onExport = () => {
    const stage = (id: string) =>
      profile.pipelineColumns.find((c) => c.id === id)?.label ?? id;
    const rows = cards.map((c) => ({
      client_name: c.clientName,
      client_email: c.clientEmail ?? "",
      client_phone: c.clientPhone ?? "",
      pipeline_stage: stage(c.columnId),
      tags: c.tags.join("; "),
      last_contacted_at: c.lastContactedAt,
      created_at: c.createdAt,
      ...c.fields,
    }));
    const csv = toCsv(rows);
    downloadCsv(`${profile.workspaceType}-crm-${new Date().toISOString().slice(0, 10)}.csv`, csv);
  };

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-lg border border-border/60 bg-surface-2 p-1">
          {([
            { id: "board", label: "Pipeline Board", icon: KanbanSquare },
            { id: "table", label: "Data Table", icon: TableIcon },
          ] as const).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setMode(t.id)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition",
                mode === t.id
                  ? "bg-accent-dynamic text-[color:var(--accent-foreground)]"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <t.icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          ))}
        </div>
        <Button
          size="sm"
          variant="outline"
          onClick={onExport}
          disabled={cards.length === 0}
          className="h-8 gap-1.5"
        >
          <Download className="h-3.5 w-3.5" /> Download CSV
        </Button>
      </div>

      {mode === "board" ? <KanbanBoard /> : <DataTableView onEdit={setEditing} />}

      <EditClientDialog
        card={editing}
        open={editing !== null}
        onOpenChange={(o) => !o && setEditing(null)}
      />
    </div>
  );
}
