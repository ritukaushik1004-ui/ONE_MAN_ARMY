import { useState } from "react";
import {
  DndContext,
  PointerSensor,
  useSensor,
  useSensors,
  useDraggable,
  useDroppable,
  type DragEndEvent,
} from "@dnd-kit/core";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useWorkspace } from "@/components/workspace/WorkspaceProvider";
import { useCrm } from "./CrmProvider";
import { daysSince, isStale, tagColor, waLink, type CrmCard } from "./useCrmCards";
import { EditClientDialog } from "./EditClientDialog";
import { GripVertical, Loader2, MessageCircle, Pencil } from "lucide-react";
import { cn } from "@/lib/utils";


export function KanbanBoard() {
  const { profile } = useWorkspace();
  const { cards, moveCard, loading, error } = useCrm();
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }));
  const [editing, setEditing] = useState<CrmCard | null>(null);

  const onDragEnd = (e: DragEndEvent) => {
    const { active, over } = e;
    if (!over) return;
    moveCard(String(active.id), String(over.id));
  };

  return (
    <div>
      <div className="mb-4 flex items-end justify-between">
        <div>
          <div className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
            Polymorphic Pipeline
          </div>
          <h3 className="mt-2 font-display text-xl font-semibold tracking-tight">
            {profile.shortName} workflow
          </h3>
          <p className="mt-1 text-xs text-muted-foreground">
            Showing rows where business_profile = {profile.workspaceType}
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          {loading && <Loader2 className="h-3 w-3 animate-spin" />}
          {error
            ? <span className="text-destructive">DB error · {error}</span>
            : `${cards.length} card${cards.length === 1 ? "" : "s"} · drag between columns`}
        </div>
      </div>

      <DndContext sensors={sensors} onDragEnd={onDragEnd}>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          {profile.pipelineColumns.map((col) => {
            const colCards = cards.filter((c) => c.columnId === col.id);
            return (
              <Column key={col.id} id={col.id} label={col.label} count={colCards.length}>
                {colCards.length === 0 && <EmptyState />}
                {colCards.map((card) => (
                  <KanbanCardItem
                    key={card.id}
                    card={card}
                    onEdit={() => setEditing(card)}
                  />
                ))}
              </Column>
            );
          })}
        </div>
      </DndContext>

      <EditClientDialog
        card={editing}
        open={editing !== null}
        onOpenChange={(o) => !o && setEditing(null)}
      />
    </div>
  );
}

function Column({
  id, label, count, children,
}: { id: string; label: string; count: number; children: React.ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({ id });
  return (
    <div
      ref={setNodeRef}
      className={cn(
        "flex flex-col rounded-xl border border-border/60 bg-surface/50 p-3 transition",
        isOver && "border-accent-dynamic bg-accent-soft",
      )}
    >
      <div className="mb-3 flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-accent-dynamic" />
          <span className="text-xs font-semibold uppercase tracking-[0.14em] text-foreground/80">
            {label}
          </span>
        </div>
        <span className="rounded-md bg-surface-2 px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
          {count}
        </span>
      </div>
      <div className="flex min-h-[180px] flex-col gap-2">{children}</div>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-1 items-center justify-center rounded-lg border border-dashed border-border/60 px-3 py-6 text-center text-xs text-muted-foreground">
      Drop a card here
    </div>
  );
}

function KanbanCardItem({ card, onEdit }: { card: CrmCard; onEdit: () => void }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: card.id });
  const style = transform
    ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` }
    : undefined;

  const entries = Object.entries(card.fields).filter(
    ([k]) => k !== "client_phone" && k !== "client_email" && k !== "client_name",
  );
  const [primaryKey, primaryValue] = entries[0] ?? ["client_name", card.clientName];
  const rest = entries.slice(1);
  const stale = isStale(card.lastContactedAt);

  return (
    <Card
      ref={setNodeRef}
      style={style}
      className={cn(
        "border-border/60 bg-card p-3 shadow-sm transition",
        isDragging && "opacity-60 ring-1 ring-accent-dynamic",
      )}
    >
      <div className="flex items-start gap-2">
        <button
          type="button"
          {...attributes}
          {...listeners}
          className="mt-0.5 shrink-0 cursor-grab text-muted-foreground/60 active:cursor-grabbing"
          aria-label="Drag card"
        >
          <GripVertical className="h-3.5 w-3.5" />
        </button>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <div className="text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                {labelize(primaryKey)}
              </div>
              <div className="truncate text-sm font-semibold text-foreground">{primaryValue}</div>
            </div>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={onEdit}
              className="-mr-1 -mt-1 h-7 px-2 text-[11px] text-muted-foreground hover:text-foreground"
            >
              <Pencil className="mr-1 h-3 w-3" /> Edit
            </Button>
          </div>

          {(card.tags.length > 0 || stale) && (
            <div className="mt-2 flex flex-wrap gap-1">
              {card.tags.map((t) => (
                <span
                  key={t}
                  className={cn(
                    "rounded-md px-1.5 py-0.5 text-[10px] font-medium ring-1 ring-inset",
                    tagColor(t),
                  )}
                >
                  {t}
                </span>
              ))}
              {stale && (
                <span className="rounded-md bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-medium text-amber-300 ring-1 ring-inset ring-amber-400/30">
                  ⚠️ Nudge: Stale Lead · {daysSince(card.lastContactedAt)}d
                </span>
              )}
            </div>
          )}

          {card.clientPhone && (
            <div className="mt-2 flex items-center gap-1.5 text-[11px] text-muted-foreground">
              <span className="truncate">{card.clientPhone}</span>
              <a
                href={waLink(card.clientPhone, card.clientName)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-5 w-5 items-center justify-center rounded-md text-emerald-400 hover:bg-emerald-500/10"
                aria-label="Open in WhatsApp"
                onClick={(e) => e.stopPropagation()}
              >
                <MessageCircle className="h-3 w-3" />
              </a>
            </div>
          )}

          {rest.length > 0 && (
            <dl className="mt-2.5 space-y-1 border-t border-border/40 pt-2">
              {rest.map(([k, v]) => (
                <div key={k} className="flex gap-2 text-[11px]">
                  <dt className="w-24 shrink-0 text-muted-foreground">{labelize(k)}</dt>
                  <dd className="min-w-0 flex-1 truncate text-foreground/90">{v}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </div>
    </Card>
  );
}

function labelize(key: string) {
  return key.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

