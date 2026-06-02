import { LayoutDashboard, KanbanSquare, Megaphone, Wallet } from "lucide-react";
import { cn } from "@/lib/utils";

export type SectionId = "command" | "crm" | "content" | "finance";

const items: { id: SectionId; label: string; icon: typeof LayoutDashboard }[] = [
  { id: "command", label: "Command Center", icon: LayoutDashboard },
  { id: "crm", label: "CRM Pipeline", icon: KanbanSquare },
  { id: "content", label: "Content Workbench", icon: Megaphone },
  { id: "finance", label: "Financial Workbench", icon: Wallet },
];

export function Sidebar({
  active,
  onSelect,
}: {
  active: SectionId;
  onSelect: (id: SectionId) => void;
}) {
  return (
    <aside className="hidden w-60 shrink-0 border-r border-border/60 bg-sidebar/60 p-4 lg:block">
      <div className="mb-3 px-2 text-[10px] uppercase tracking-[0.22em] text-muted-foreground">
        Workspace
      </div>
      <nav className="space-y-1">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = item.id === active;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelect(item.id)}
              className={cn(
                "group flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm transition",
                isActive
                  ? "bg-accent-soft text-foreground"
                  : "text-muted-foreground hover:bg-surface-2 hover:text-foreground",
              )}
            >
              <Icon
                className={cn(
                  "h-4 w-4 transition",
                  isActive ? "text-accent-dynamic" : "text-muted-foreground group-hover:text-foreground",
                )}
              />
              <span className="font-medium">{item.label}</span>
              {isActive && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-accent-dynamic" />}
            </button>
          );
        })}
      </nav>
    </aside>
  );
}
