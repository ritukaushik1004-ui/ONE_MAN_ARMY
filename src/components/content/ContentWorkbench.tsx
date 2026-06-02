import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Loader2, Sparkles, Save, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { useWorkspace } from "@/components/workspace/WorkspaceProvider";
import { useAuth } from "@/components/auth/AuthProvider";
import { supabase } from "@/integrations/supabase/client";
import { ContentPlannerGrid } from "./ContentPlannerGrid";

const MASTER_GEM_URL =
  "https://gemini.google.com/gem/1_NMTzOnLiCJTz_2WVdXNFq5na7ZNa15K?usp=sharing";

const VOICE_ARCHETYPES = [
  "Nurturing Healer",
  "Elite Strategist",
  "No-Fluff Operator",
  "Thoughtful Academic",
] as const;

const THEME_MIXES = ["Subtle Motif", "Full Campaign Focus"] as const;

const CAMPAIGN_THEMES = [
  "May: Mental Health Awareness Month",
  "September: Suicide Prevention Month",
  "October: Breast Cancer Awareness Month",
  "None (General Care)",
] as const;

const splitWords = (s: string) =>
  s
    .split(",")
    .map((w) => w.trim())
    .filter(Boolean);

export function ContentWorkbench() {
  const { profile } = useWorkspace();
  const { user } = useAuth();

  const [anchor, setAnchor] = useState("");
  const [theme, setTheme] = useState<string>("None (General Care)");
  const [mix, setMix] = useState<(typeof THEME_MIXES)[number]>("Subtle Motif");

  // Brand vault state
  const [archetype, setArchetype] = useState<(typeof VOICE_ARCHETYPES)[number]>(
    "Nurturing Healer",
  );
  const [bannedInput, setBannedInput] = useState("");
  const [greenInput, setGreenInput] = useState("");
  const [vaultLoading, setVaultLoading] = useState(false);
  const [vaultSaving, setVaultSaving] = useState(false);

  // Load brand vault on mount / user change
  useEffect(() => {
    if (!user?.id) return;
    setVaultLoading(true);
    supabase
      .from("ghost_coo_brand_voice")
      .select("voice_archetype, banned_words, greenlight_words")
      .eq("user_id", user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (data) {
          if (
            (VOICE_ARCHETYPES as readonly string[]).includes(data.voice_archetype)
          ) {
            setArchetype(data.voice_archetype as (typeof VOICE_ARCHETYPES)[number]);
          }
          setBannedInput((data.banned_words ?? []).join(", "));
          setGreenInput((data.greenlight_words ?? []).join(", "));
        }
        setVaultLoading(false);
      });
  }, [user?.id]);

  const [plannerSignal, setPlannerSignal] = useState<{ nonce: number; topic: string } | null>(null);


  const onSaveVault = async () => {
    if (!user?.id) {
      toast.error("Please sign in to save brand voice.");
      return;
    }
    setVaultSaving(true);
    const { error: upErr } = await supabase
      .from("ghost_coo_brand_voice")
      .upsert(
        {
          user_id: user.id,
          subscriber_email: user.email ?? null,
          voice_archetype: archetype,
          banned_words: splitWords(bannedInput),
          greenlight_words: splitWords(greenInput),
        },
        { onConflict: "user_id" },
      );
    setVaultSaving(false);
    if (upErr) {
      toast.error("Could not save brand vault", { description: upErr.message });
    } else {
      toast.success("Brand vault saved");
    }
  };

  const onGenerate = async () => {
    const trimmed = anchor.trim();
    if (trimmed.length < 4) {
      toast.error("Add a core insight before generating.");
      return;
    }
    const block = `[SUBSCRIBER WORKSPACE]: ${profile.name}

[VOICE ARCHETYPE]: ${archetype}

[CAMPAIGN THEME]: ${theme}

[THEME MIX WEIGHT]: ${mix}

[CORE INSIGHT TO PROCESS]: "${trimmed}"`;

    try {
      await navigator.clipboard.writeText(block);
      toast.success("📋 Content Prompt Copied!", {
        description: "Paste it into your open Gem tab.",
      });
    } catch {
      // Fallback for older browsers / insecure contexts
      const ta = document.createElement("textarea");
      ta.value = block;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand("copy");
        toast.success("📋 Content Prompt Copied!", {
          description: "Paste it into your open Gem tab.",
        });
      } catch {
        toast.error("Could not copy to clipboard. Please copy manually.");
      }
      document.body.removeChild(ta);
    }

    // Append a planner row with this insight as the topic
    setPlannerSignal({ nonce: Date.now(), topic: trimmed });
  };


  return (
    <section className="space-y-6">
      <div>
        <div className="text-[11px] uppercase tracking-[0.22em] text-muted-foreground">
          Content Workbench
        </div>
        <h2 className="mt-2 font-display text-2xl font-semibold tracking-tight">
          Multi-channel brand engine
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          One insight, three native surfaces — pre-tuned to {profile.shortName}.
        </p>
      </div>

      {/* Brand Vault */}
      <Card className="border-border/60 bg-card p-6">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-[10px] uppercase tracking-[0.22em] text-accent-dynamic">
              Your Brand Vault
            </div>
            <h3 className="mt-1 font-display text-lg font-semibold">
              Voice & vocabulary controls
            </h3>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={onSaveVault}
            disabled={vaultSaving || vaultLoading}
          >
            {vaultSaving ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <>
                <Save className="mr-1.5 h-3.5 w-3.5" /> Save Vault
              </>
            )}
          </Button>
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-3">
          <div>
            <Label className="text-xs font-medium text-muted-foreground">
              Voice Archetype
            </Label>
            <Select
              value={archetype}
              onValueChange={(v) => setArchetype(v as (typeof VOICE_ARCHETYPES)[number])}
            >
              <SelectTrigger className="mt-2 bg-surface-2">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {VOICE_ARCHETYPES.map((v) => (
                  <SelectItem key={v} value={v}>
                    {v}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs font-medium text-muted-foreground">
              Banned Words (comma-separated)
            </Label>
            <Input
              value={bannedInput}
              onChange={(e) => setBannedInput(e.target.value)}
              placeholder="cure, guarantee, miracle"
              className="mt-2 bg-surface-2"
            />
          </div>
          <div>
            <Label className="text-xs font-medium text-muted-foreground">
              Green-Light Words (comma-separated)
            </Label>
            <Input
              value={greenInput}
              onChange={(e) => setGreenInput(e.target.value)}
              placeholder="ritual, recalibrate, grounded"
              className="mt-2 bg-surface-2"
            />
          </div>
        </div>
      </Card>

      {/* Generator */}
      <Card className="border-border/60 bg-card p-6">
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <Label className="text-xs font-medium text-muted-foreground">
              Factual Campaign Theme
            </Label>
            <Select value={theme} onValueChange={setTheme}>
              <SelectTrigger className="mt-2 bg-surface-2">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CAMPAIGN_THEMES.map((t) => (
                  <SelectItem key={t} value={t}>
                    {t}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs font-medium text-muted-foreground">
              Theme Mix
            </Label>
            <Select
              value={mix}
              onValueChange={(v) => setMix(v as (typeof THEME_MIXES)[number])}
            >
              <SelectTrigger className="mt-2 bg-surface-2">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {THEME_MIXES.map((m) => (
                  <SelectItem key={m} value={m}>
                    {m}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <Label htmlFor="anchor" className="mt-5 block text-xs font-medium text-muted-foreground">
          Core Insight / Conceptual Anchor
        </Label>
        <Textarea
          id="anchor"
          rows={4}
          value={anchor}
          onChange={(e) => setAnchor(e.target.value)}
          maxLength={800}
          placeholder={profile.contentAnchorPlaceholder}
          className="mt-2 resize-none border-border/70 bg-surface-2 text-sm leading-relaxed"
        />
        <p className="mt-2 text-xs text-muted-foreground">{anchor.length} / 800</p>

        <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
          <Button
            variant="outline"
            asChild
          >
            <a
              href={MASTER_GEM_URL}
              target="_blank"
              rel="noopener noreferrer"
            >
              <ExternalLink className="mr-1.5 h-4 w-4" />
              🔗 Open Master Gem Engine
            </a>
          </Button>
          <Button
            onClick={onGenerate}
            className="bg-accent-dynamic font-medium text-[color:var(--accent-foreground)] hover:opacity-90"
          >
            <Sparkles className="mr-1.5 h-4 w-4" /> Generate Tailored Brand Content
          </Button>
        </div>

        <div className="mt-4 rounded-md border border-border/60 bg-surface-2/60 p-3 text-xs leading-relaxed text-muted-foreground">
          💡 New here? Click <span className="font-medium text-foreground">"Open Master Gem Engine"</span> and select <span className="font-medium text-foreground">"Create a copy"</span> to permanently upload your own multi-page brand guideline PDFs. If you are in a hurry, just type your insight below, click generate, and paste it straight in!
        </div>
      </Card>

      <div>
        <div className="text-[10px] uppercase tracking-[0.22em] text-accent-dynamic">
          Content Planner
        </div>
        <h3 className="mt-1 font-display text-lg font-semibold">
          Month-by-month tracking grid
        </h3>
      </div>
      <ContentPlannerGrid appendSignal={plannerSignal} />
    </section>
  );
}

