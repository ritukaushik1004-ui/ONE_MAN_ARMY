import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ChevronLeft, ChevronRight, Plus, Trash2, CalendarDays } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";

export type PlannerStatus = "Planned" | "Scheduled" | "Posted";
export type PlannerPlatform =
  | "LinkedIn"
  | "Instagram"
  | "Blog"
  | "Newsletter"
  | "Custom";

export type PlannerRow = {
  id: string;
  date: string; // YYYY-MM-DD
  topic: string;
  platform: PlannerPlatform;
  customPlatform?: string;
  status: PlannerStatus;
};

const PLATFORMS: PlannerPlatform[] = [
  "LinkedIn",
  "Instagram",
  "Blog",
  "Newsletter",
  "Custom",
];
const STATUSES: PlannerStatus[] = ["Planned", "Scheduled", "Posted"];

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const monthKey = (year: number, monthIdx: number) =>
  `${year}-${String(monthIdx + 1).padStart(2, "0")}`;

const storageKey = (email: string | null | undefined, mk: string) =>
  `ghost_coo_planner::${email ?? "anon"}::${mk}`;

const uid = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2);

const defaultMay2026: PlannerRow[] = [
  {
    id: uid(),
    date: "2026-05-04",
    topic: "Introduction to Mental Health Awareness Month",
    platform: "Instagram",
    status: "Planned",
  },
  {
    id: uid(),
    date: "2026-05-06",
    topic: "3 Hidden Signs of Executive Burnout",
    platform: "LinkedIn",
    status: "Planned",
  },
  {
    id: uid(),
    date: "2026-05-08",
    topic: "Why Sleep Deprivation Locks Up Muscle Alignment",
    platform: "Blog",
    status: "Planned",
  },
  {
    id: uid(),
    date: "2026-05-10",
    topic: "Weekly Mindset & Nervous System Recalibration",
    platform: "Newsletter",
    status: "Planned",
  },
];

const statusBadgeClass: Record<PlannerStatus, string> = {
  Planned:
    "bg-amber-500/15 text-amber-300 border-amber-500/30 hover:bg-amber-500/20",
  Scheduled:
    "bg-sky-500/15 text-sky-300 border-sky-500/30 hover:bg-sky-500/20",
  Posted:
    "bg-emerald-500/20 text-emerald-300 border-emerald-500/40 hover:bg-emerald-500/25",
};

type Props = {
  /** When parent triggers generate, it bumps this counter and provides a topic to append. */
  appendSignal?: { nonce: number; topic: string } | null;
};

export function ContentPlannerGrid({ appendSignal }: Props) {
  const { user } = useAuth();
  const email = user?.email ?? null;

  // Default to May 2026 per spec ("defaulting to the current date: May 2026")
  const [cursor, setCursor] = useState<{ y: number; m: number }>({
    y: 2026,
    m: 4, // May (0-indexed)
  });
  const mk = useMemo(() => monthKey(cursor.y, cursor.m), [cursor]);
  const [rows, setRows] = useState<PlannerRow[]>([]);
  const [loaded, setLoaded] = useState(false);

  // Load on month / user change
  useEffect(() => {
    setLoaded(false);
    if (typeof window === "undefined") return;
    try {
      const raw = localStorage.getItem(storageKey(email, mk));
      if (raw) {
        setRows(JSON.parse(raw) as PlannerRow[]);
      } else if (mk === "2026-05") {
        // Auto-populate May 2026 template
        setRows(defaultMay2026.map((r) => ({ ...r, id: uid() })));
      } else {
        setRows([]);
      }
    } catch {
      setRows([]);
    }
    setLoaded(true);
  }, [email, mk]);

  // Persist
  useEffect(() => {
    if (!loaded || typeof window === "undefined") return;
    try {
      localStorage.setItem(storageKey(email, mk), JSON.stringify(rows));
    } catch {
      /* ignore quota */
    }
  }, [rows, email, mk, loaded]);

  // External append (from Generate button)
  const lastSignalRef = useMemo(() => ({ current: 0 }), []);
  useEffect(() => {
    if (!appendSignal) return;
    if (appendSignal.nonce === lastSignalRef.current) return;
    lastSignalRef.current = appendSignal.nonce;
    if (!loaded) return;
    const today = new Date();
    const inCursorMonth =
      today.getFullYear() === cursor.y && today.getMonth() === cursor.m;
    const date = inCursorMonth
      ? today.toISOString().slice(0, 10)
      : `${mk}-15`;
    setRows((prev) => [
      ...prev,
      {
        id: uid(),
        date,
        topic: appendSignal.topic.slice(0, 140),
        platform: "Instagram",
        status: "Planned",
      },
    ]);
  }, [appendSignal, loaded, cursor, mk, lastSignalRef]);

  const updateRow = (id: string, patch: Partial<PlannerRow>) =>
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));

  const deleteRow = (id: string) =>
    setRows((prev) => prev.filter((r) => r.id !== id));

  const addRow = () => {
    setRows((prev) => [
      ...prev,
      {
        id: uid(),
        date: `${mk}-15`,
        topic: "",
        platform: "Instagram",
        status: "Planned",
      },
    ]);
  };

  const prevMonth = () =>
    setCursor(({ y, m }) =>
      m === 0 ? { y: y - 1, m: 11 } : { y, m: m - 1 },
    );
  const nextMonth = () =>
    setCursor(({ y, m }) =>
      m === 11 ? { y: y + 1, m: 0 } : { y, m: m + 1 },
    );

  const minDate = `${mk}-01`;
  const lastDay = new Date(cursor.y, cursor.m + 1, 0).getDate();
  const maxDate = `${mk}-${String(lastDay).padStart(2, "0")}`;

  const sorted = useMemo(
    () => [...rows].sort((a, b) => a.date.localeCompare(b.date)),
    [rows],
  );

  return (
    <Card className="border-border/60 bg-card p-0 overflow-hidden">
      {/* Month switcher */}
      <div className="flex items-center justify-between gap-3 border-b border-border/60 bg-surface-2/60 px-4 py-3">
        <Button
          variant="ghost"
          size="sm"
          onClick={prevMonth}
          className="text-muted-foreground hover:text-foreground"
        >
          <ChevronLeft className="mr-1 h-4 w-4" /> Previous Month
        </Button>
        <div className="flex items-center gap-2">
          <CalendarDays className="h-4 w-4 text-accent-dynamic" />
          <span className="font-display text-base font-semibold tracking-tight">
            {MONTH_NAMES[cursor.m]} {cursor.y}
          </span>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={nextMonth}
          className="text-muted-foreground hover:text-foreground"
        >
          Next Month <ChevronRight className="ml-1 h-4 w-4" />
        </Button>
      </div>

      {/* Header (desktop) */}
      <div className="hidden grid-cols-[150px_1fr_180px_160px_40px] gap-3 border-b border-border/50 bg-surface-2/30 px-4 py-2 text-[10px] uppercase tracking-[0.18em] text-muted-foreground md:grid">
        <div>Date</div>
        <div>Topic</div>
        <div>Platform</div>
        <div>Status</div>
        <div />
      </div>

      {/* Rows */}
      <div className="divide-y divide-border/40">
        {sorted.length === 0 && (
          <div className="px-4 py-8 text-center text-sm text-muted-foreground">
            No content planned for {MONTH_NAMES[cursor.m]} {cursor.y} yet.
          </div>
        )}
        {sorted.map((row) => (
          <div
            key={row.id}
            className="grid grid-cols-1 gap-2 px-4 py-3 md:grid-cols-[150px_1fr_180px_160px_40px] md:items-center md:gap-3"
          >
            <Input
              type="date"
              value={row.date}
              min={minDate}
              max={maxDate}
              onChange={(e) => updateRow(row.id, { date: e.target.value })}
              className="h-9 bg-surface-2 text-xs"
            />
            <Input
              value={row.topic}
              onChange={(e) => updateRow(row.id, { topic: e.target.value })}
              placeholder="Topic / hook..."
              className="h-9 bg-surface-2 text-sm"
            />
            <div className="flex gap-2">
              <Select
                value={row.platform}
                onValueChange={(v) =>
                  updateRow(row.id, { platform: v as PlannerPlatform })
                }
              >
                <SelectTrigger className="h-9 bg-surface-2 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PLATFORMS.map((p) => (
                    <SelectItem key={p} value={p}>
                      {p === "Custom" ? "Custom..." : p}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {row.platform === "Custom" && (
                <Input
                  value={row.customPlatform ?? ""}
                  onChange={(e) =>
                    updateRow(row.id, { customPlatform: e.target.value })
                  }
                  placeholder="Custom"
                  className="h-9 w-24 bg-surface-2 text-xs"
                />
              )}
            </div>
            <Select
              value={row.status}
              onValueChange={(v) =>
                updateRow(row.id, { status: v as PlannerStatus })
              }
            >
              <SelectTrigger
                className={`h-9 border text-xs font-medium ${statusBadgeClass[row.status]}`}
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {STATUSES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => deleteRow(row.id)}
              className="h-8 w-8 text-muted-foreground hover:text-destructive"
              aria-label="Delete row"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        ))}
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between border-t border-border/60 bg-surface-2/40 px-4 py-3">
        <span className="text-xs text-muted-foreground">
          {sorted.length} item{sorted.length === 1 ? "" : "s"} · saved locally
        </span>
        <Button
          size="sm"
          onClick={addRow}
          className="bg-accent-dynamic font-medium text-[color:var(--accent-foreground)] hover:opacity-90"
        >
          <Plus className="mr-1.5 h-4 w-4" /> Add Content Row
        </Button>
      </div>
    </Card>
  );
}
