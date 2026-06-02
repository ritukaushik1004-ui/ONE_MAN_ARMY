import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Loader2, Plus } from "lucide-react";

import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { useWorkspace } from "@/components/workspace/WorkspaceProvider";
import { useAuth } from "@/components/auth/AuthProvider";
import { useCrm } from "./CrmProvider";

export function IntakeForm() {
  const { profile } = useWorkspace();
  const { addCard } = useCrm();
  const { user, loading: authLoading } = useAuth();
  const [submitting, setSubmitting] = useState(false);

  const schema = useMemo(() => {
    const shape: Record<string, z.ZodString> = {};
    profile.intakeFields.forEach((f) => {
      let s = z
        .string()
        .trim()
        .min(1, { message: `${f.label} is required` })
        .max(500, { message: `${f.label} is too long` });
      if (f.type === "url") {
        s = s.regex(/^https?:\/\/[^\s]+$/i, { message: `${f.label} must be a valid URL` });
      } else if (f.type === "email") {
        s = s.regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, { message: `${f.label} must be a valid email` });
      } else if (f.type === "tel") {
        s = s.regex(/^[+\d][\d\s\-().]{6,}$/, { message: `${f.label} must be a valid phone number` });
      }
      shape[f.name] = s;
    });
    return z.object(shape);
  }, [profile]);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<Record<string, string>>({
    resolver: zodResolver(schema),
    // re-init when profile changes
    values: Object.fromEntries(profile.intakeFields.map((f) => [f.name, ""])),
  });

  const onSubmit = handleSubmit(async (values) => {
    if (!user) {
      toast.error("Your session expired", {
        description: "Please sign in again to save records.",
      });
      return;
    }
    setSubmitting(true);
    try {
      await addCard(values, profile.pipelineColumns[0].id);
      toast.success("Intake captured", {
        description: `Saved to ghost_coo_crm as ${profile.workspaceType} · visible in your pipeline`,
      });
      reset(Object.fromEntries(profile.intakeFields.map((f) => [f.name, ""])));
    } catch (err) {
      const e = err as { message?: string; code?: string; details?: string; hint?: string };
      console.error("[intake] save failed", e);
      const desc = [e.message, e.code && `code ${e.code}`, e.details, e.hint]
        .filter(Boolean)
        .join(" · ");
      toast.error("Could not save intake", {
        description: desc || "The database rejected the record.",
      });
    } finally {
      setSubmitting(false);
    }
  });

  return (
    <Card className="border-border/60 bg-card p-6">
      <div>
        <div className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
          Dynamic Intake
        </div>
        <h3 className="mt-2 font-display text-xl font-semibold tracking-tight">
          {profile.intakeTitle}
        </h3>
        <p className="mt-1 text-sm text-muted-foreground">{profile.intakeSubtitle}</p>
      </div>

      <form onSubmit={onSubmit} className="mt-6 space-y-4">
        {profile.intakeFields.map((f) => {
          const err = errors[f.name]?.message as string | undefined;
          return (
            <div key={f.name} className="space-y-1.5">
              <Label htmlFor={f.name} className="text-xs font-medium text-muted-foreground">
                {f.label}
              </Label>
              {f.type === "textarea" ? (
                <Textarea
                  id={f.name}
                  rows={3}
                  placeholder={f.placeholder}
                  className="resize-none border-border/70 bg-surface-2"
                  {...register(f.name)}
                />
              ) : (
                <Input
                  id={f.name}
                  type={f.type === "url" ? "url" : f.type === "email" ? "email" : f.type === "tel" ? "tel" : "text"}
                  placeholder={f.placeholder}
                  className="border-border/70 bg-surface-2"
                  {...register(f.name)}
                />
              )}
              {err && <p className="text-xs text-destructive">{err}</p>}
            </div>
          );
        })}

        <Button
          type="submit"
          disabled={submitting || authLoading || !user}
          className="mt-2 w-full bg-accent-dynamic font-medium text-[color:var(--accent-foreground)] hover:opacity-90"
        >
          {submitting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : !user && !authLoading ? (
            <>Sign in to save</>
          ) : (
            <>
              <Plus className="mr-1.5 h-4 w-4" /> Add to Pipeline
            </>
          )}
        </Button>
      </form>
    </Card>
  );
}
