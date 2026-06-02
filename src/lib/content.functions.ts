import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const InputSchema = z.object({
  anchor: z.string().min(4).max(2000),
  theme: z.string().max(200).optional().nullable(),
  themeMix: z.enum(["Subtle Motif", "Full Campaign Focus"]).default("Subtle Motif"),
  businessProfile: z.string().min(1).max(80),
});

type Output = {
  instagram: string;
  linkedin: string;
  blog: string;
};

export const generateBrandContent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => InputSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { supabase, userId, claims } = context;
    const email = (claims as { email?: string })?.email ?? null;

    // Load brand voice
    const { data: voice } = await supabase
      .from("ghost_coo_brand_voice")
      .select("voice_archetype, banned_words, greenlight_words")
      .eq("user_id", userId)
      .maybeSingle();

    const archetype = voice?.voice_archetype ?? "Nurturing Healer";
    const banned: string[] = (voice?.banned_words as string[] | null) ?? [];
    const greenlight: string[] = (voice?.greenlight_words as string[] | null) ?? [];

    const mixInstruction =
      data.themeMix === "Subtle Motif"
        ? `Theme MIX = SUBTLE MOTIF. Keep ~80% of the copy focused on the practitioner's general service offering and core insight. Use the calendar theme only as a soft, contextual hook in the opening — do NOT make the entire piece about the theme.`
        : `Theme MIX = FULL CAMPAIGN FOCUS. Center the entire piece on the calendar theme, weaving the practitioner's service offering in as a supporting CTA.`;

    const themeLine =
      data.theme && data.theme !== "None (General Care)"
        ? `Calendar theme: ${data.theme}.`
        : `No calendar theme — keep copy evergreen and practice-focused.`;

    const bannedLine = banned.length
      ? `BANNED WORDS — never use, paraphrase around them: ${banned.join(", ")}.`
      : `No banned words.`;
    const greenLine = greenlight.length
      ? `Preferred / green-light vocabulary to favor: ${greenlight.join(", ")}.`
      : ``;

    const system = `You are a brand copy generator for a ${data.businessProfile} practitioner.
Voice archetype: ${archetype}. Match its tone precisely.
${themeLine}
${mixInstruction}
${bannedLine}
${greenLine}
Return ONLY valid JSON matching: {"instagram": string, "linkedin": string, "blog": string}.
- instagram: punchy 1-2 sentence hook (<240 chars) for a square IG post.
- linkedin: 90-140 word professional post, first-person, ends with a question or CTA.
- blog: a single compelling blog headline (no body), <120 chars.`;

    const apiKey = process.env.LOVABLE_API_KEY;
    if (!apiKey) {
      throw new Error("LOVABLE_API_KEY not configured");
    }

    const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: system },
          { role: "user", content: `Core insight / anchor:\n${data.anchor}` },
        ],
        response_format: { type: "json_object" },
      }),
    });

    if (!res.ok) {
      const text = await res.text();
      console.error("[content] AI gateway error", res.status, text);
      if (res.status === 429) throw new Error("Rate limit reached. Please wait a moment and retry.");
      if (res.status === 402) throw new Error("AI credits exhausted. Add credits in Settings → Workspace → Usage.");
      throw new Error("Generation failed. Please retry.");
    }

    const payload = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const raw = payload.choices?.[0]?.message?.content ?? "{}";

    let parsed: Output;
    try {
      const obj = JSON.parse(raw) as Partial<Output>;
      parsed = {
        instagram: String(obj.instagram ?? "").trim(),
        linkedin: String(obj.linkedin ?? "").trim(),
        blog: String(obj.blog ?? "").trim(),
      };
    } catch {
      throw new Error("Generation returned malformed JSON.");
    }

    // Hard banned-word filter (defense in depth)
    const sanitize = (s: string) =>
      banned.reduce(
        (acc, w) =>
          w
            ? acc.replace(new RegExp(`\\b${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "gi"), "—")
            : acc,
        s,
      );
    const output: Output = {
      instagram: sanitize(parsed.instagram),
      linkedin: sanitize(parsed.linkedin),
      blog: sanitize(parsed.blog),
    };

    // Archive
    await supabase.from("ghost_coo_content_vault").insert({
      user_id: userId,
      subscriber_email: email,
      business_profile: data.businessProfile,
      anchor: data.anchor,
      theme: data.theme ?? null,
      theme_mix: data.themeMix,
      instagram: output.instagram,
      linkedin: output.linkedin,
      blog: output.blog,
    });

    return output;
  });
