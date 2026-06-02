import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { profileConfigs, type ProfileId } from "@/components/workspace/profileConfig";
import { useAuth } from "@/components/auth/AuthProvider";

export const MAKE_WEBHOOK_URL = "https://hook.eu1.make.com/pc4y8st316kvg8elw1zahtdzt6sysn6g";

export type CrmCard = {
  id: string;
  businessProfile: string;
  columnId: string;
  createdAt: string;
  lastContactedAt: string | null;
  clientName: string;
  clientEmail: string | null;
  clientPhone: string | null;
  tags: string[];
  fields: Record<string, string>;
};

type Row = {
  id: string;
  business_profile: string;
  pipeline_stage: string;
  created_at: string;
  last_contacted_at: string;
  tags: string[] | null;
  client_name: string;
  client_email: string | null;
  custom_metadata: Record<string, string> | null;
  patient_name: string | null;
  primary_ailment: string | null;
  prescription_duration: string | null;
  instruction_video_link: string | null;
  contact_name: string | null;
  core_life_blocker: string | null;
  networking_origin: string | null;
  company_name: string | null;
  sme_infrastructure_stack: string | null;
  target_automation_goal: string | null;
};

const PROFILE_FIELD_COLUMNS = [
  "patient_name",
  "primary_ailment",
  "prescription_duration",
  "instruction_video_link",
  "contact_name",
  "core_life_blocker",
  "networking_origin",
  "company_name",
  "sme_infrastructure_stack",
  "target_automation_goal",
] as const;

type ProfileFieldColumn = (typeof PROFILE_FIELD_COLUMNS)[number];

const PROFILE_FIELD_MAP: Record<string, readonly ProfileFieldColumn[]> = {
  therapist: [],
  service_provider: ["company_name"],
  coach_consultant: ["company_name"],
};

function profileColumnFields(row: Row) {
  return Object.fromEntries(
    PROFILE_FIELD_COLUMNS.flatMap((column) => {
      const value = row[column];
      return value ? [[column, value]] : [];
    }),
  ) as Record<string, string>;
}

const PHONE_KEYS = ["client_phone", "phone", "contact_phone"];

function extractPhone(meta: Record<string, string> | null | undefined): string | null {
  if (!meta) return null;
  for (const k of PHONE_KEYS) if (meta[k]) return meta[k];
  return null;
}

const rowToCard = (r: Row): CrmCard => {
  const meta = (r.custom_metadata ?? {}) as Record<string, string>;
  // The DB defaults last_contacted_at to now() at insert time, so a brand-new
  // record looks "contacted" even though no real outreach happened yet.
  // Treat any last_contacted_at within 5s of created_at as "Not Contacted".
  let lastContactedAt: string | null = r.last_contacted_at ?? null;
  if (lastContactedAt && r.created_at) {
    const lc = new Date(lastContactedAt).getTime();
    const cr = new Date(r.created_at).getTime();
    if (Number.isFinite(lc) && Number.isFinite(cr) && Math.abs(lc - cr) < 5_000) {
      lastContactedAt = null;
    }
  }
  return {
    id: r.id,
    businessProfile: r.business_profile,
    columnId: r.pipeline_stage,
    createdAt: r.created_at,
    lastContactedAt,
    clientName: r.client_name,
    clientEmail: r.client_email,
    clientPhone: extractPhone(meta),
    tags: Array.isArray(r.tags) ? r.tags : [],
    fields: {
      ...meta,
      ...profileColumnFields(r),
      client_name: r.client_name,
      ...(r.client_email ? { client_email: r.client_email } : {}),
    },
  };
};

const EMAIL_KEYS = ["email", "client_email", "contact_email"];
const NAME_KEYS = ["client_name", "patient_name", "contact_name", "company_name"];

function normalizeOptionalField(value: string | undefined) {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

function buildProfileColumnPayload(activeBusinessProfile: string, fields: Record<string, string>) {
  const payload = Object.fromEntries(
    PROFILE_FIELD_COLUMNS.map((column) => [column, null]),
  ) as Record<ProfileFieldColumn, string | null>;

  for (const column of PROFILE_FIELD_MAP[activeBusinessProfile] ?? PROFILE_FIELD_COLUMNS) {
    payload[column] = normalizeOptionalField(fields[column]);
  }

  return payload;
}

function dispatchWebhook(payload: Record<string, unknown>) {
  try {
    fetch(MAKE_WEBHOOK_URL, {
      method: "POST",
      mode: "no-cors",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }).catch(() => {});
  } catch {
    /* noop */
  }
}

export function useCrmCards(profileId: ProfileId) {
  const businessProfile = profileConfigs[profileId].workspaceType;
  const { user } = useAuth();
  const userId = user?.id;
  const [cards, setCards] = useState<CrmCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) {
      setCards([]);
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    setError(null);
    supabase
      .from("ghost_coo_crm")
      .select("*")
      .eq("user_id", userId)
      .eq("business_profile", businessProfile)
      .order("created_at", { ascending: false })
      .then(({ data, error }) => {
        if (!active) return;
        if (error) {
          console.error("[ghost_coo_crm] fetch failed", error);
          setError(error.message);
          setCards([]);
        } else {
          setCards((data as unknown as Row[]).map(rowToCard));
        }
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [businessProfile, userId]);

  const addCard = useCallback(
    async (fields: Record<string, string>, columnId: string) => {
      if (!userId) throw new Error("You must be signed in to save records.");

      const nameKey = NAME_KEYS.find((k) => fields[k]);
      const emailKey = EMAIL_KEYS.find((k) => fields[k]);
      const clientName = (nameKey && fields[nameKey]) || Object.values(fields)[0] || "Unnamed";
      const clientEmail = emailKey ? fields[emailKey] : null;

      const { data, error } = await supabase
        .from("ghost_coo_crm")
        .insert({
          business_profile: businessProfile,
          pipeline_stage: columnId,
          client_name: clientName,
          client_email: clientEmail,
          custom_metadata: fields,
          user_id: userId,
          ...buildProfileColumnPayload(businessProfile, fields),
        })
        .select()
        .single();
      if (error) {
        console.error("[ghost_coo_crm] insert failed", error);
        throw error;
      }
      const card = rowToCard(data as unknown as Row);
      setCards((prev) => [card, ...prev]);

      dispatchWebhook({
        event: "client_intake",
        client_name: card.clientName,
        client_email: card.clientEmail,
        custom_metadata: data?.custom_metadata ?? fields,
        business_profile: card.businessProfile,
        pipeline_stage: card.columnId,
        record_id: card.id,
        submitted_at: new Date().toISOString(),
      });

      return card;
    },
    [businessProfile, userId],
  );

  const moveCard = useCallback(
    async (cardId: string, columnId: string) => {
      const now = new Date().toISOString();
      setCards((prev) =>
        prev.map((c) => (c.id === cardId ? { ...c, columnId, lastContactedAt: now } : c)),
      );
      const { error } = await supabase
        .from("ghost_coo_crm")
        .update({ pipeline_stage: columnId, last_contacted_at: now })
        .eq("id", cardId)
        .eq("user_id", userId ?? "");
      if (error) console.error("[ghost_coo_crm] move failed", error);
    },
    [userId],
  );

  const updateCard = useCallback(
    async (
      cardId: string,
      patch: {
        clientName: string;
        clientEmail: string | null;
        pipelineStage: string;
        customMetadata: Record<string, string>;
        tags?: string[];
      },
    ) => {
      if (!userId) throw new Error("You must be signed in to update records.");
      const { data, error } = await supabase
        .from("ghost_coo_crm")
        .update({
          client_name: patch.clientName,
          client_email: patch.clientEmail,
          pipeline_stage: patch.pipelineStage,
          custom_metadata: patch.customMetadata,
          ...(patch.tags ? { tags: patch.tags } : {}),
          ...buildProfileColumnPayload(businessProfile, patch.customMetadata),
        })
        .eq("id", cardId)
        .eq("user_id", userId)
        .select()
        .single();
      if (error) {
        console.error("[ghost_coo_crm] update failed", error);
        throw error;
      }
      const updated = rowToCard(data as unknown as Row);
      setCards((prev) => prev.map((c) => (c.id === cardId ? updated : c)));

      dispatchWebhook({
        event: "client_update",
        client_name: updated.clientName,
        client_email: updated.clientEmail,
        custom_metadata: patch.customMetadata,
        business_profile: updated.businessProfile,
        pipeline_stage: updated.columnId,
        record_id: updated.id,
        updated_at: new Date().toISOString(),
      });

      return updated;
    },
    [businessProfile, userId],
  );

  const touchCard = useCallback(
    async (cardId: string) => {
      const now = new Date().toISOString();
      setCards((prev) =>
        prev.map((c) => (c.id === cardId ? { ...c, lastContactedAt: now } : c)),
      );
      if (!userId) return;
      const { error } = await supabase
        .from("ghost_coo_crm")
        .update({ last_contacted_at: now })
        .eq("id", cardId)
        .eq("user_id", userId);
      if (error) console.error("[ghost_coo_crm] touch failed", error);
    },
    [userId],
  );

  const deleteCard = useCallback(
    async (cardId: string) => {
      if (!userId) throw new Error("You must be signed in to delete records.");
      const prev = cards;
      setCards((p) => p.filter((c) => c.id !== cardId));
      const { error } = await supabase
        .from("ghost_coo_crm")
        .delete()
        .eq("id", cardId)
        .eq("user_id", userId);
      if (error) {
        console.error("[ghost_coo_crm] delete failed", error);
        setCards(prev);
        throw error;
      }
    },
    [cards, userId],
  );

  return { cards, addCard, moveCard, updateCard, touchCard, deleteCard, loading, error };
}

export function daysSince(iso: string | null | undefined): number | null {
  if (!iso) return null;
  const t = new Date(iso).getTime();
  if (!Number.isFinite(t)) return null;
  return Math.floor((Date.now() - t) / 86_400_000);
}

export function isStale(iso: string | null | undefined): boolean {
  const d = daysSince(iso);
  return d !== null && d > 7;
}

const TAG_PALETTE = [
  "bg-sky-500/10 text-sky-300 ring-sky-400/30",
  "bg-emerald-500/10 text-emerald-300 ring-emerald-400/30",
  "bg-amber-500/10 text-amber-300 ring-amber-400/30",
  "bg-violet-500/10 text-violet-300 ring-violet-400/30",
  "bg-rose-500/10 text-rose-300 ring-rose-400/30",
  "bg-cyan-500/10 text-cyan-300 ring-cyan-400/30",
];

export function tagColor(tag: string): string {
  let h = 0;
  for (let i = 0; i < tag.length; i++) h = (h * 31 + tag.charCodeAt(i)) | 0;
  return TAG_PALETTE[Math.abs(h) % TAG_PALETTE.length];
}

export function waLink(phone: string, name?: string): string {
  const digits = phone.replace(/[^\d]/g, "");
  const msg = encodeURIComponent(
    `Hi${name ? ` ${name.split(" ")[0]}` : ""}, following up on our conversation — do you have a few minutes this week?`,
  );
  return `https://wa.me/${digits}?text=${msg}`;
}
