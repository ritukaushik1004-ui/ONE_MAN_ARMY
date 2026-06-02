import { useEffect, useState, type KeyboardEvent } from "react";
import { Loader2, X } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useWorkspace } from "@/components/workspace/WorkspaceProvider";
import { useCrm } from "./CrmProvider";
import { tagColor, type CrmCard } from "./useCrmCards";
import { cn } from "@/lib/utils";

type Props = {
  card: CrmCard | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

// Map various metadata keys to our structured form slots
const PRIMARY_KEYS = ["primary_ailment", "primary_concern", "service", "service_requested", "service_scope"];
const DURATION_KEYS = ["prescription_duration", "duration", "timeline", "milestone"];
const RESOURCE_KEYS = ["instruction_video_link", "resource_link", "video_link", "reference", "reference_link"];
const NOTES_KEYS = ["notes", "internal_notes", "progress_notes", "client_notes"];

const STRUCTURED_KEYS = new Set([
  ...PRIMARY_KEYS,
  ...DURATION_KEYS,
  ...RESOURCE_KEYS,
  ...NOTES_KEYS,
  "client_name",
  "client_email",
  "client_phone",
  "phone",
  "contact_phone",
  "email",
  "contact_email",
]);

function pick(meta: Record<string, string>, keys: string[]): string {
  for (const k of keys) {
    const v = meta[k];
    if (v && v.trim()) return v;
  }
  return "";
}

export function EditClientDialog({ card, open, onOpenChange }: Props) {
  const { profile } = useWorkspace();
  const { updateCard } = useCrm();
  const [clientName, setClientName] = useState("");
  const [clientEmail, setClientEmail] = useState("");
  const [pipelineStage, setPipelineStage] = useState("");
  const [primary, setPrimary] = useState("");
  const [duration, setDuration] = useState("");
  const [resource, setResource] = useState("");
  const [notes, setNotes] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!card) return;
    const { client_name: _n, client_email: _e, ...meta } = card.fields;
    void _n;
    void _e;
    setClientName(card.clientName ?? "");
    setClientEmail(card.clientEmail ?? "");
    setPipelineStage(card.columnId);
    setPrimary(pick(meta, PRIMARY_KEYS));
    setDuration(pick(meta, DURATION_KEYS));
    setResource(pick(meta, RESOURCE_KEYS));
    setNotes(pick(meta, NOTES_KEYS));
    setTags(card.tags ?? []);
    setTagInput("");
  }, [card]);

  if (!card) return null;

  const addTag = (raw: string) => {
    const t = raw.trim();
    if (!t) return;
    setTags((prev) => (prev.includes(t) ? prev : [...prev, t]));
    setTagInput("");
  };

  const removeTag = (t: string) => setTags((prev) => prev.filter((x) => x !== t));

  const onTagKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      addTag(tagInput);
    } else if (e.key === "Backspace" && !tagInput && tags.length > 0) {
      setTags((prev) => prev.slice(0, -1));
    }
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientName.trim()) {
      toast.error("Client name is required");
      return;
    }

    // Preserve any unknown metadata keys we didn't surface as inputs
    const passthrough: Record<string, string> = {};
    for (const [k, v] of Object.entries(card.fields)) {
      if (!STRUCTURED_KEYS.has(k) && v) passthrough[k] = v;
    }

    const customMetadata: Record<string, string> = {
      ...passthrough,
      ...(primary.trim() ? { primary_ailment: primary.trim() } : {}),
      ...(duration.trim() ? { prescription_duration: duration.trim() } : {}),
      ...(resource.trim() ? { instruction_video_link: resource.trim() } : {}),
      ...(notes.trim() ? { notes: notes.trim() } : {}),
    };

    setSubmitting(true);
    try {
      await updateCard(card.id, {
        clientName: clientName.trim(),
        clientEmail: clientEmail.trim() || null,
        pipelineStage,
        customMetadata,
        tags,
      });
      toast.success("Client updated");
      onOpenChange(false);
    } catch (err) {
      toast.error("Could not update client", {
        description: (err as Error).message,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Edit Client</DialogTitle>
          <DialogDescription>
            Update client details, pipeline stage, and tracking notes.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-muted-foreground">Client Name</Label>
            <Input value={clientName} onChange={(e) => setClientName(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-muted-foreground">Client Email</Label>
            <Input
              type="email"
              value={clientEmail}
              onChange={(e) => setClientEmail(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-muted-foreground">Pipeline Stage</Label>
            <Select value={pipelineStage} onValueChange={setPipelineStage}>
              <SelectTrigger className="border-border/70 bg-surface-2">
                <SelectValue placeholder="Select a stage" />
              </SelectTrigger>
              <SelectContent>
                {profile.pipelineColumns.map((col) => (
                  <SelectItem key={col.id} value={col.id}>
                    {col.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-muted-foreground">
              Primary Concern / Service Requested
            </Label>
            <Input
              value={primary}
              onChange={(e) => setPrimary(e.target.value)}
              placeholder="e.g. Anxiety management, Website redesign…"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-muted-foreground">
              Duration / Timeline
            </Label>
            <Input
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              placeholder="e.g. 6 weeks, Q3 2026 milestone…"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-muted-foreground">
              Resource / Video Link
            </Label>
            <Input
              value={resource}
              onChange={(e) => setResource(e.target.value)}
              placeholder="https://…"
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-muted-foreground">Tags</Label>
            <div className="flex flex-wrap items-center gap-1.5 rounded-md border border-border/70 bg-surface-2 px-2 py-1.5">
              {tags.map((t) => (
                <span
                  key={t}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset",
                    tagColor(t),
                  )}
                >
                  {t}
                  <button
                    type="button"
                    onClick={() => removeTag(t)}
                    className="inline-flex h-3.5 w-3.5 items-center justify-center rounded-sm hover:bg-foreground/10"
                    aria-label={`Remove ${t}`}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
              <input
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={onTagKeyDown}
                onBlur={() => tagInput && addTag(tagInput)}
                placeholder={tags.length === 0 ? "Type a tag and press Enter…" : "Add tag…"}
                className="min-w-[120px] flex-1 bg-transparent text-xs outline-none placeholder:text-muted-foreground"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-muted-foreground">
              Internal Progress Notes
            </Label>
            <Textarea
              rows={5}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Track session updates, follow-ups, or context…"
              className="resize-none border-border/70 bg-surface-2 text-sm"
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={submitting}
              className="bg-accent-dynamic font-medium text-[color:var(--accent-foreground)] hover:opacity-90"
            >
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save Changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
