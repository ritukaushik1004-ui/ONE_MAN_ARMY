## Refactor: Saved Backend Records → Scalable Client Directory

Rework `src/components/crm/SavedRecordsPanel.tsx` into a compact, searchable, paginated grid with a side drawer for full details. No backend or schema changes — pure frontend on existing `useCrm()` data.

### 1. Control Row (replaces big header block)
Slim top bar with:
- Search input (icon + placeholder "Search clients, companies, or stacks…") — filters across `clientName`, `clientEmail`, and all `fields` values (covers company name, automation goal, stack, etc.).
- Pipeline stage dropdown (shadcn `Select`) populated from `profile.pipelineColumns` plus an "All stages" option.
- Small muted right-side counter ("X of Y records").

Keeps section title as a single small uppercase eyebrow ("Saved Records") to stay consistent with the dark-mode aesthetic, but drops the oversized heading + description + side badge.

### 2. Compact Card Grid
Replace the 2-column heavy cards with a uniform responsive grid (1 col mobile, 2 cols md, 3 cols xl). Each card shows ONLY:
- Bold client/company name (single line, truncated).
- Stage badge using the existing accent-soft pill style.
- Relative timestamp ("2 hours ago", "3 days ago") via a small local `timeAgo()` helper — no new deps.

The whole card is a `<button>` — hover lift + ring. All secondary fields (email, phone, company, automation goal, infra stack, other metadata) are hidden from this view entirely.

### 3. Detail Drawer (side sheet)
Use shadcn `Sheet` (`side="right"`) — already available in the project. On card click, open with the selected record:
- Header: client name + stage badge + close (`X`) button (Sheet provides this; keep it visible top-right).
- Body sections, each as a labelled row:
  - Contact — Client Email, Client Phone (with the existing WhatsApp `wa.me` icon button if phone exists, reusing `waLink()` from `useCrmCards.ts`).
  - Business — Company Name, Target Automation Goal, SME Infrastructure Stack, plus any other profile-specific fields present.
  - Meta — Business profile, Created at (absolute), Last contacted (absolute + relative), Tags.
- Empty fields render as muted "—" so the layout stays consistent.

### 4. Pagination
Client-side, fixed page size = 6. Bottom row with:
- "Previous" / "Next" outline buttons (disabled at bounds).
- Centered "Page X of N" indicator.

Page resets to 1 whenever the search query or stage filter changes. Empty-state message replaces the grid when filters return zero matches.

### Technical notes
- Single-file change: `src/components/crm/SavedRecordsPanel.tsx`.
- Imports added: `Input`, `Select` family, `Sheet` family, `Button`, `Search` + `X` + `MessageCircle` icons from `lucide-react`.
- New local helper `timeAgo(iso)` (≈15 lines, no dep).
- Reuses `useCrm()`, `useWorkspace()`, `tagColor`, `waLink` already exported from existing modules.
- No changes to `CrmProvider`, `useCrmCards`, database, or RLS.
