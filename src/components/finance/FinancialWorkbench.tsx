import { useCallback, useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import {
  Loader2,
  Sparkles,
  Upload,
  Pencil,
  Trash2,
  ArrowDownCircle,
  ArrowUpCircle,
  Search,
  Download,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/components/auth/AuthProvider";
import { useWorkspace } from "@/components/workspace/WorkspaceProvider";
import { cn } from "@/lib/utils";
import { toCsv, downloadCsv } from "@/lib/csv";

type TxnType = "credit" | "debit";

type LedgerRow = {
  id: string;
  subscriber_id: string;
  business_profile: string;
  transaction_type: TxnType;
  amount: number;
  party_name: string | null;
  description: string | null;
  accounting_head: string | null;
  gst_applicable: boolean;
  created_at: string;
};

const DEFAULT_HEADS: Record<string, string[]> = {
  therapist: [
    "Client Sessions",
    "Clinical Supplies",
    "Insurance Payouts",
    "Supervision",
    "Practice Software",
    "Rent",
    "Continuing Education",
  ],
  service_provider: [
    "Contractor Fees",
    "Retainers",
    "Software Tools",
    "Hardware",
    "Marketing",
    "Project Bonuses",
    "Travel",
  ],
  coach_consultant: [
    "1:1 Coaching",
    "Group Programs",
    "Course Sales",
    "Platform Fees",
    "Ads & Lead Gen",
    "Live Events",
    "Subscriptions",
  ],
};

type CurrencyCode = "INR" | "USD";
const CURRENCY_SYMBOL: Record<CurrencyCode, string> = { INR: "₹", USD: "$" };

function formatCurrency(n: number, code: CurrencyCode) {
  const locale = code === "INR" ? "en-IN" : "en-US";
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: code,
    maximumFractionDigits: 2,
  }).format(n);
}

const CREATE_HEAD_SENTINEL = "__create_head__";

export function FinancialWorkbench() {
  const { user } = useAuth();
  const { profile } = useWorkspace();
  const userId = user?.id;
  const workspaceType = profile.workspaceType;

  const [currency, setCurrency] = useState<CurrencyCode>("INR");
  const [customHeads, setCustomHeads] = useState<Record<string, string[]>>({});
  const [createHeadOpen, setCreateHeadOpen] = useState(false);
  const [newHeadName, setNewHeadName] = useState("");

  const accountingHeads = useMemo(
    () => [
      ...(DEFAULT_HEADS[workspaceType] ?? []),
      ...(customHeads[workspaceType] ?? []),
    ],
    [workspaceType, customHeads],
  );

  const blankForm = useMemo(
    () => ({
      transaction_type: "credit" as TxnType,
      amount: "",
      party_name: "",
      description: "",
      accounting_head: accountingHeads[0] ?? "Misc",
      gst_applicable: false,
    }),
    [accountingHeads],
  );

  const [rows, setRows] = useState<LedgerRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(blankForm);
  const [submitting, setSubmitting] = useState(false);
  const [rawText, setRawText] = useState("");
  const [scanning, setScanning] = useState(false);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [editing, setEditing] = useState<LedgerRow | null>(null);
  const [search, setSearch] = useState("");
  const [headFilter, setHeadFilter] = useState<string>("__all__");
  const [page, setPage] = useState(0);
  const PAGE_SIZE = 5;

  // Reset default head when workspace changes
  useEffect(() => {
    setForm((f) => ({
      ...f,
      accounting_head: accountingHeads.includes(f.accounting_head)
        ? f.accounting_head
        : accountingHeads[0] ?? "Misc",
    }));
  }, [accountingHeads]);

  const onHeadChange = (v: string) => {
    if (v === CREATE_HEAD_SENTINEL) {
      setCreateHeadOpen(true);
      return;
    }
    setForm((f) => ({ ...f, accounting_head: v }));
  };

  const onCreateHead = () => {
    const name = newHeadName.trim();
    if (!name) {
      toast.error("Enter a head name");
      return;
    }
    if (accountingHeads.includes(name)) {
      toast.error("Head already exists");
      return;
    }
    setCustomHeads((p) => ({
      ...p,
      [workspaceType]: [...(p[workspaceType] ?? []), name],
    }));
    setForm((f) => ({ ...f, accounting_head: name }));
    setNewHeadName("");
    setCreateHeadOpen(false);
    toast.success(`Added "${name}"`);
  };

  const load = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    const { data, error } = await supabase
      .from("ghost_coo_ledger")
      .select("*")
      .eq("subscriber_id", userId)
      .order("created_at", { ascending: false });
    if (error) {
      console.error("[ghost_coo_ledger] load", error);
      toast.error("Could not load ledger", { description: error.message });
    } else {
      setRows((data ?? []) as LedgerRow[]);
    }
    setLoading(false);
  }, [userId]);

  useEffect(() => {
    load();
  }, [load]);

  const { credits, debits, net } = useMemo(() => {
    let c = 0;
    let d = 0;
    for (const r of rows) {
      const a = Number(r.amount) || 0;
      if (r.transaction_type === "credit") c += a;
      else d += a;
    }
    return { credits: c, debits: d, net: c - d };
  }, [rows]);

  const ledgerHeads = useMemo(() => {
    const s = new Set<string>();
    rows.forEach((r) => r.accounting_head && s.add(r.accounting_head));
    return Array.from(s).sort();
  }, [rows]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (headFilter !== "__all__" && (r.accounting_head ?? "") !== headFilter) return false;
      if (!q) return true;
      return (
        (r.party_name ?? "").toLowerCase().includes(q) ||
        (r.description ?? "").toLowerCase().includes(q) ||
        (r.accounting_head ?? "").toLowerCase().includes(q)
      );
    });
  }, [rows, search, headFilter]);

  const pageCount = Math.max(1, Math.ceil(filteredRows.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount - 1);
  const pagedRows = useMemo(
    () => filteredRows.slice(safePage * PAGE_SIZE, safePage * PAGE_SIZE + PAGE_SIZE),
    [filteredRows, safePage],
  );

  useEffect(() => {
    setPage(0);
  }, [search, headFilter]);

  const onExportCsv = () => {
    if (filteredRows.length === 0) {
      toast.error("No rows to export");
      return;
    }
    const csv = toCsv(
      filteredRows.map((r) => ({
        date: new Date(r.created_at).toISOString(),
        type: r.transaction_type,
        party: r.party_name ?? "",
        accounting_head: r.accounting_head ?? "",
        amount: r.amount,
        gst_applicable: r.gst_applicable ? "yes" : "no",
        description: r.description ?? "",
      })),
      ["date", "type", "party", "accounting_head", "amount", "gst_applicable", "description"],
    );
    downloadCsv(`ledger-${new Date().toISOString().slice(0, 10)}.csv`, csv);
    toast.success("Ledger exported");
  };

  const commit = async () => {
    if (!userId) {
      toast.error("Session expired", { description: "Please sign in again." });
      return;
    }
    const amt = parseFloat(form.amount);
    if (!isFinite(amt) || amt <= 0) {
      toast.error("Enter a valid amount");
      return;
    }
    setSubmitting(true);
    const { data, error } = await supabase
      .from("ghost_coo_ledger")
      .insert({
        subscriber_id: userId,
        business_profile: profile.workspaceType,
        transaction_type: form.transaction_type,
        amount: amt,
        party_name: form.party_name.trim() || null,
        description: form.description.trim() || null,
        accounting_head: form.accounting_head,
        gst_applicable: form.gst_applicable,
      })
      .select()
      .single();
    setSubmitting(false);
    if (error) {
      console.error(error);
      toast.error("Could not save entry", { description: error.message });
      return;
    }
    setRows((p) => [data as LedgerRow, ...p]);
    setForm(blankForm);
    setUploadedFile(null);
    setRawText("");
    toast.success("Committed to ledger");
  };

  const onDelete = async (id: string) => {
    if (!userId) return;
    const prev = rows;
    setRows((p) => p.filter((r) => r.id !== id));
    const { error } = await supabase
      .from("ghost_coo_ledger")
      .delete()
      .eq("id", id)
      .eq("subscriber_id", userId);
    if (error) {
      setRows(prev);
      toast.error("Delete failed", { description: error.message });
    } else {
      toast.success("Entry removed");
    }
  };

  const onSaveEdit = async () => {
    if (!editing || !userId) return;
    const amt = Number(editing.amount);
    if (!isFinite(amt) || amt <= 0) {
      toast.error("Enter a valid amount");
      return;
    }
    const { data, error } = await supabase
      .from("ghost_coo_ledger")
      .update({
        transaction_type: editing.transaction_type,
        amount: amt,
        party_name: editing.party_name?.trim() || null,
        description: editing.description?.trim() || null,
        accounting_head: editing.accounting_head,
        gst_applicable: editing.gst_applicable,
      })
      .eq("id", editing.id)
      .eq("subscriber_id", userId)
      .select()
      .single();
    if (error) {
      toast.error("Update failed", { description: error.message });
      return;
    }
    setRows((p) => p.map((r) => (r.id === editing.id ? (data as LedgerRow) : r)));
    setEditing(null);
    toast.success("Entry updated");
  };

  const acceptFile = (f: File | undefined | null) => {
    if (!f) return;
    const ok = /\.(pdf|jpe?g|png)$/i.test(f.name);
    if (!ok) {
      toast.error("Unsupported file", { description: "Use PDF, JPEG, or PNG." });
      return;
    }
    setUploadedFile(f);
    toast.success(`Loaded ${f.name}`);
  };

  const onFileDrop = (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    acceptFile(e.dataTransfer.files?.[0]);
  };

  const mockExtract = (name: string) => {
    const isExpense = /receipt|invoice|bill|expense/i.test(name);
    setForm((f) => ({
      ...f,
      transaction_type: isExpense ? "debit" : "credit",
      amount: (Math.round((50 + Math.random() * 950) * 100) / 100).toFixed(2),
      party_name: name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").slice(0, 60),
      description: `Auto-extracted from ${name}`,
      accounting_head: accountingHeads[0] ?? "Misc",
    }));
  };

  const parseRawText = (text: string) => {
    const clean = text.trim();
    // Amount: prefer "grand total" / "total" / "amount" lines, else largest number
    let amount = 0;
    const totalLine = clean.match(
      /(?:grand\s*total|total\s*due|amount\s*due|total|amount|balance)[^\d-]{0,12}([\d,]+(?:\.\d{1,2})?)/i,
    );
    if (totalLine) {
      amount = parseFloat(totalLine[1].replace(/,/g, ""));
    } else {
      const nums = [...clean.matchAll(/(?<![\w.])([\d,]+\.\d{2})(?![\w])/g)]
        .map((m) => parseFloat(m[1].replace(/,/g, "")))
        .filter((n) => isFinite(n));
      if (nums.length) amount = Math.max(...nums);
    }

    // Vendor: first non-empty line, or "from: X" / "vendor: X" / "merchant: X"
    let vendor = "";
    const vendorMatch = clean.match(
      /(?:vendor|merchant|from|billed\s*by|sold\s*by|payee)\s*[:\-]\s*([^\n\r]{2,80})/i,
    );
    if (vendorMatch) {
      vendor = vendorMatch[1].trim();
    } else {
      const firstLine = clean.split(/\r?\n/).map((l) => l.trim()).find(Boolean);
      if (firstLine) vendor = firstLine.slice(0, 80);
    }

    // Debit vs credit signal
    const debitSignal =
      /(grand\s*total|paid\s*via|credit\s*card|debit\s*card|invoice|receipt|bill|expense|amount\s*due|payable)/i.test(
        clean,
      );
    const creditSignal = /(received|deposit|payment\s*from|credited|income|refund)/i.test(clean);
    const txnType: TxnType = creditSignal && !debitSignal ? "credit" : "debit";

    // Summary sentence
    const summary =
      `${txnType === "debit" ? "Payment to" : "Payment from"} ${vendor || "vendor"}` +
      (amount > 0 ? ` for ${CURRENCY_SYMBOL[currency]}${amount.toFixed(2)}` : "") +
      ".";

    return { amount, vendor, txnType, summary };
  };

  const onProcessAI = async () => {
    if (!uploadedFile && !rawText.trim()) {
      toast.error("Drop a file or paste text first");
      return;
    }
    setScanning(true);
    setTimeout(() => {
      setScanning(false);
      if (rawText.trim()) {
        const { amount, vendor, txnType, summary } = parseRawText(rawText);
        setForm((f) => ({
          ...f,
          transaction_type: txnType,
          amount: amount > 0 ? amount.toFixed(2) : f.amount,
          party_name: vendor || f.party_name,
          description: summary,
        }));
        toast.success("Slip extracted from text", {
          description: "Review the values on the right, then commit.",
        });
      } else if (uploadedFile) {
        mockExtract(uploadedFile.name);
        toast.success("Slip extracted", {
          description: "Review the values on the right, then commit.",
        });
      }
    }, 700);
  };

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="text-[11px] uppercase tracking-[0.22em] text-muted-foreground">
            Financial Workbench
          </div>
          <h2 className="mt-2 font-display text-2xl font-semibold tracking-tight">
            Real-time cash flow & ledger
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Capture every credit and debit — scoped to your account, ready for {profile.shortName}.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Label className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
            Currency
          </Label>
          <Select value={currency} onValueChange={(v) => setCurrency(v as CurrencyCode)}>
            <SelectTrigger className="h-9 w-[130px] bg-surface-2">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="INR">INR (₹)</SelectItem>
              <SelectItem value="USD">USD ($)</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Metric cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <MetricCard
          label="Total Revenues (Credits)"
          value={formatCurrency(credits, currency)}
          tone="credit"
          icon={<ArrowUpCircle className="h-4 w-4" />}
        />
        <MetricCard
          label="Total Expenses (Debits)"
          value={formatCurrency(debits, currency)}
          tone="debit"
          icon={<ArrowDownCircle className="h-4 w-4" />}
        />
        <MetricCard
          label="Net Profit Margin"
          value={formatCurrency(net, currency)}
          tone={net >= 0 ? "credit" : "debit"}
        />
      </div>


      {/* Input console */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="border-border/60 bg-card p-6">
          <div className="text-[10px] uppercase tracking-[0.18em] text-accent-dynamic">
            AI Smart Scan
          </div>
          <h3 className="mt-1 font-display text-lg font-semibold">Upload Invoice / Receipt</h3>

          <label
            htmlFor="ledger-file"
            onDragOver={(e) => e.preventDefault()}
            onDrop={onFileDrop}
            className={cn(
              "mt-4 flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed px-4 py-8 text-center transition",
              uploadedFile
                ? "border-emerald-500/60 bg-emerald-500/5"
                : "border-border/70 bg-surface-2/50 hover:border-accent-dynamic/60 hover:bg-surface-2",
            )}
          >
            {uploadedFile ? (
              <>
                <div className="text-2xl leading-none">✅</div>
                <div className="text-sm font-medium text-emerald-300">
                  {uploadedFile.name} loaded
                </div>
                <div className="text-[11px] text-muted-foreground">
                  {(uploadedFile.size / 1024).toFixed(1)} KB · click to replace
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    setUploadedFile(null);
                    setRawText("");
                  }}
                  className="mt-1 text-[11px] text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
                >
                  Remove
                </button>
              </>
            ) : (
              <>
                <Upload className="h-5 w-5 text-muted-foreground" />
                <div className="text-sm font-medium">Drag & drop, or click to browse</div>
                <div className="text-[11px] text-muted-foreground">
                  Accepted formats: PDF, JPEG, PNG
                </div>
              </>
            )}
            <input
              id="ledger-file"
              type="file"
              accept=".pdf,image/jpeg,image/png"
              className="hidden"
              onChange={(e) => {
                acceptFile(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </label>


          <div className="mt-4">
            <Label htmlFor="raw-text" className="text-xs font-medium text-muted-foreground">
              Or Paste Raw Invoice/Receipt Text String
            </Label>
            <Textarea
              id="raw-text"
              rows={4}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder="Paste OCR text, email body, or transaction details…"
              className="mt-2 resize-none border-border/70 bg-surface-2 text-sm"
            />
          </div>

          <Button
            onClick={onProcessAI}
            disabled={scanning}
            className="mt-4 w-full bg-emerald-600 font-medium text-white hover:bg-emerald-500"
          >
            {scanning ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <>
                <Sparkles className="mr-1.5 h-4 w-4" /> Process with AI Accountant
              </>
            )}
          </Button>
        </Card>

        <Card className="border-border/60 bg-card p-6">
          <div className="text-[10px] uppercase tracking-[0.18em] text-accent-dynamic">
            Manual Transaction Slip
          </div>
          <h3 className="mt-1 font-display text-lg font-semibold">Log a new entry</h3>

          <div className="mt-4 grid grid-cols-2 gap-1 rounded-lg border border-border/60 bg-surface-2 p-1">
            {(["credit", "debit"] as TxnType[]).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setForm((f) => ({ ...f, transaction_type: t }))}
                className={cn(
                  "rounded-md px-3 py-1.5 text-sm font-medium transition",
                  form.transaction_type === t
                    ? t === "credit"
                      ? "bg-emerald-600/90 text-white"
                      : "bg-rose-600/90 text-white"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {t === "credit" ? "Money In / Credit" : "Money Out / Debit"}
              </button>
            ))}
          </div>

          <div className="mt-4 grid gap-3">
            <Field label="Amount">
              <Input
                type="number"
                step="0.01"
                min="0"
                value={form.amount}
                onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
                placeholder="0.00"
                className="bg-surface-2"
              />
            </Field>
            <Field label="Client / Vendor Name">
              <Input
                value={form.party_name}
                onChange={(e) => setForm((f) => ({ ...f, party_name: e.target.value }))}
                maxLength={120}
                className="bg-surface-2"
              />
            </Field>
            <Field label="Description">
              <Textarea
                rows={2}
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                maxLength={500}
                className="resize-none bg-surface-2"
              />
            </Field>
            <Field label="Accounting Head">
              <Select value={form.accounting_head} onValueChange={onHeadChange}>
                <SelectTrigger className="bg-surface-2">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {accountingHeads.map((h) => (
                    <SelectItem key={h} value={h}>
                      {h}
                    </SelectItem>
                  ))}
                  <SelectItem value={CREATE_HEAD_SENTINEL} className="text-accent-dynamic">
                    + Create Custom Head
                  </SelectItem>
                </SelectContent>
              </Select>
            </Field>
            <div className="flex items-center justify-between rounded-md border border-border/60 bg-surface-2 px-3 py-2">
              <Label htmlFor="gst" className="text-xs font-medium text-muted-foreground">
                GST Applicable
              </Label>
              <Switch
                id="gst"
                checked={form.gst_applicable}
                onCheckedChange={(v) => setForm((f) => ({ ...f, gst_applicable: v }))}
              />
            </div>
          </div>

          <Button
            onClick={commit}
            disabled={submitting || !userId}
            className="mt-4 w-full bg-accent-dynamic font-medium text-[color:var(--accent-foreground)] hover:opacity-90"
          >
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : "Commit to Ledger"}
          </Button>
        </Card>
      </div>

      {/* Ledger table */}
      <Card className="border-border/60 bg-card">
        <div className="flex items-center justify-between border-b border-border/50 px-5 py-4">
          <div>
            <div className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
              Global Accounting Ledger
            </div>
            <h3 className="mt-0.5 font-display text-base font-semibold">Your transactions</h3>
          </div>
          <div className="text-xs text-muted-foreground">
            {filteredRows.length} of {rows.length} entries
          </div>
        </div>

        {/* Controls bar: search, filter, export */}
        <div className="flex flex-wrap items-center gap-2 border-b border-border/50 px-5 py-3">
          <div className="relative min-w-[200px] flex-1">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="🔍 Search by vendor, client, or details..."
              className="h-9 bg-surface-2 pl-8"
            />
          </div>
          <Select value={headFilter} onValueChange={setHeadFilter}>
            <SelectTrigger className="h-9 w-[200px] bg-surface-2">
              <SelectValue placeholder="All Accounting Heads" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__all__">All Accounting Heads</SelectItem>
              {ledgerHeads.map((h) => (
                <SelectItem key={h} value={h}>
                  {h}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            onClick={onExportCsv}
            variant="outline"
            className="h-9 gap-1.5"
          >
            <Download className="h-3.5 w-3.5" />
            Export Ledger CSV
          </Button>
        </div>


        <div className="overflow-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead className="sticky top-0 bg-card text-[11px] uppercase tracking-wider text-muted-foreground">
              <tr className="border-b border-border/50">
                <th className="px-5 py-2 text-left font-medium">Date</th>
                <th className="px-3 py-2 text-left font-medium">Type</th>
                <th className="px-3 py-2 text-left font-medium">Party</th>
                <th className="px-3 py-2 text-left font-medium">Head</th>
                <th className="px-3 py-2 text-right font-medium">Amount</th>
                <th className="px-3 py-2 text-center font-medium">GST</th>
                <th className="px-5 py-2 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-muted-foreground">
                    <Loader2 className="mx-auto h-4 w-4 animate-spin" />
                  </td>
                </tr>
              ) : filteredRows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-sm text-muted-foreground">
                    {rows.length === 0
                      ? "No entries yet. Commit your first transaction above."
                      : "No transactions match your search or filter."}
                  </td>
                </tr>
              ) : (
                pagedRows.map((r) => (
                  <tr key={r.id} className="border-b border-border/40 hover:bg-surface-2/40">
                    <td className="px-5 py-2.5 whitespace-nowrap text-xs text-muted-foreground">
                      {new Date(r.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-3 py-2.5">
                      <span
                        className={cn(
                          "inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium",
                          r.transaction_type === "credit"
                            ? "bg-emerald-500/10 text-emerald-400"
                            : "bg-rose-500/10 text-rose-400/80",
                        )}
                      >
                        {r.transaction_type === "credit" ? "+ Credit" : "- Debit"}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 truncate max-w-[180px]">{r.party_name ?? "—"}</td>
                    <td className="px-3 py-2.5 text-xs text-muted-foreground">
                      {r.accounting_head ?? "—"}
                    </td>
                    <td
                      className={cn(
                        "px-3 py-2.5 text-right font-medium tabular-nums",
                        r.transaction_type === "credit"
                          ? "text-emerald-400"
                          : "text-rose-400/80",
                      )}
                    >
                      {r.transaction_type === "credit" ? "+" : "-"}
                      {formatCurrency(Number(r.amount), currency)}
                    </td>
                    <td className="px-3 py-2.5 text-center text-xs text-muted-foreground">
                      {r.gst_applicable ? "Yes" : "—"}
                    </td>
                    <td className="px-5 py-2.5 text-right">
                      <div className="inline-flex gap-1">
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-7 w-7"
                          onClick={() => setEditing({ ...r })}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-7 w-7 text-rose-400/80 hover:text-rose-300"
                          onClick={() => onDelete(r.id)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {filteredRows.length > 0 && (
          <div className="flex items-center justify-between border-t border-border/50 px-5 py-3 text-xs text-muted-foreground">
            <div>
              Showing {safePage * PAGE_SIZE + 1}–
              {Math.min((safePage + 1) * PAGE_SIZE, filteredRows.length)} of{" "}
              {filteredRows.length}
            </div>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="ghost"
                className="h-7 gap-1 px-2 text-xs"
                disabled={safePage === 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Previous
              </Button>
              <span className="tabular-nums">
                {safePage + 1} / {pageCount}
              </span>
              <Button
                size="sm"
                variant="ghost"
                className="h-7 gap-1 px-2 text-xs"
                disabled={safePage >= pageCount - 1}
                onClick={() => setPage((p) => Math.min(pageCount - 1, p + 1))}
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        )}
      </Card>


      {/* Edit dialog */}
      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Edit ledger entry</DialogTitle>
          </DialogHeader>
          {editing && (
            <div className="grid gap-3">
              <div className="grid grid-cols-2 gap-1 rounded-lg border border-border/60 bg-surface-2 p-1">
                {(["credit", "debit"] as TxnType[]).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setEditing({ ...editing, transaction_type: t })}
                    className={cn(
                      "rounded-md px-3 py-1.5 text-sm font-medium transition",
                      editing.transaction_type === t
                        ? t === "credit"
                          ? "bg-emerald-600/90 text-white"
                          : "bg-rose-600/90 text-white"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {t === "credit" ? "Credit" : "Debit"}
                  </button>
                ))}
              </div>
              <Field label="Amount">
                <Input
                  type="number"
                  step="0.01"
                  value={String(editing.amount)}
                  onChange={(e) =>
                    setEditing({ ...editing, amount: Number(e.target.value) })
                  }
                />
              </Field>
              <Field label="Client / Vendor Name">
                <Input
                  value={editing.party_name ?? ""}
                  onChange={(e) => setEditing({ ...editing, party_name: e.target.value })}
                />
              </Field>
              <Field label="Description">
                <Textarea
                  rows={2}
                  value={editing.description ?? ""}
                  onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                  className="resize-none"
                />
              </Field>
              <Field label="Accounting Head">
                <Select
                  value={editing.accounting_head ?? "Misc"}
                  onValueChange={(v) => setEditing({ ...editing, accounting_head: v })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {accountingHeads.map((h) => (
                      <SelectItem key={h} value={h}>
                        {h}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <div className="flex items-center justify-between rounded-md border border-border/60 bg-surface-2 px-3 py-2">
                <Label className="text-xs font-medium text-muted-foreground">GST Applicable</Label>
                <Switch
                  checked={editing.gst_applicable}
                  onCheckedChange={(v) => setEditing({ ...editing, gst_applicable: v })}
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="ghost" onClick={() => setEditing(null)}>
              Cancel
            </Button>
            <Button
              onClick={onSaveEdit}
              className="bg-accent-dynamic text-[color:var(--accent-foreground)] hover:opacity-90"
            >
              Save changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Create Custom Head dialog */}
      <Dialog open={createHeadOpen} onOpenChange={setCreateHeadOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Add Custom Accounting Head</DialogTitle>
          </DialogHeader>
          <div className="space-y-2">
            <Label className="text-xs font-medium text-muted-foreground">Head name</Label>
            <Input
              autoFocus
              value={newHeadName}
              onChange={(e) => setNewHeadName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && onCreateHead()}
              placeholder="e.g. Equipment Lease"
              maxLength={60}
              className="bg-surface-2"
            />
            <p className="text-[11px] text-muted-foreground">
              Added to your {profile.shortName} workspace dropdown.
            </p>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setCreateHeadOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={onCreateHead}
              className="bg-accent-dynamic text-[color:var(--accent-foreground)] hover:opacity-90"
            >
              Add Head
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <Label className="text-xs font-medium text-muted-foreground">{label}</Label>
      <div className="mt-1.5">{children}</div>
    </div>
  );
}

function MetricCard({
  label,
  value,
  tone,
  icon,
}: {
  label: string;
  value: string;
  tone: "credit" | "debit";
  icon?: React.ReactNode;
}) {
  return (
    <Card className="border-border/60 bg-card p-5">
      <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
        <span>{label}</span>
        {icon && (
          <span
            className={cn(
              "flex h-7 w-7 items-center justify-center rounded-md",
              tone === "credit"
                ? "bg-emerald-500/10 text-emerald-400"
                : "bg-rose-500/10 text-rose-400/80",
            )}
          >
            {icon}
          </span>
        )}
      </div>
      <div
        className={cn(
          "mt-3 font-display text-2xl font-semibold tabular-nums",
          tone === "credit" ? "text-emerald-400" : "text-rose-400/90",
        )}
      >
        {value}
      </div>
    </Card>
  );
}
