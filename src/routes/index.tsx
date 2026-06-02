import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Toaster } from "@/components/ui/sonner";
import { AuthProvider, useAuth } from "@/components/auth/AuthProvider";
import { AuthPortal } from "@/components/auth/AuthPortal";
import { FullPageSpinner } from "@/components/ui/FullPageSpinner";
import { WorkspaceProvider } from "@/components/workspace/WorkspaceProvider";
import { CrmProvider } from "@/components/crm/CrmProvider";
import { Header } from "@/components/layout/Header";
import { Sidebar, type SectionId } from "@/components/layout/Sidebar";
import { CommandCenter } from "@/components/command-center/CommandCenter";
import { IntakeForm } from "@/components/crm/IntakeForm";
import { CrmPipeline } from "@/components/crm/CrmPipeline";
import { SavedRecordsPanel } from "@/components/crm/SavedRecordsPanel";
import { ContentWorkbench } from "@/components/content/ContentWorkbench";
import { FinancialWorkbench } from "@/components/finance/FinancialWorkbench";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Ghost COO — Adaptive SaaS Engine" },
      {
        name: "description",
        content:
          "A multi-tenant workspace that re-shapes itself around the practice you're running — therapist, service provider, or coach/consultant.",
      },
      { property: "og:title", content: "Ghost COO — Adaptive SaaS Engine" },
      {
        property: "og:description",
        content:
          "One workspace, three operating modes. Switch profile and the entire app — metrics, pipeline, content — re-renders to match.",
      },
    ],
  }),
  component: Page,
});

function Page() {
  return (
    <AuthProvider>
      <Gate />
      <Toaster theme="dark" position="bottom-right" />
    </AuthProvider>
  );
}

function Gate() {
  const { loading, session, profile, profileLoading } = useAuth();
  if (loading) return <FullPageSpinner label="Checking session…" />;
  if (!session) return <AuthPortal />;
  if (profileLoading || !profile) return <FullPageSpinner label="Loading your workspace…" />;
  return (
    <WorkspaceProvider>
      <CrmProvider>
        <Shell />
      </CrmProvider>
    </WorkspaceProvider>
  );
}

function Shell() {
  const [active, setActive] = useState<SectionId>("command");

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Header />
      <div className="mx-auto flex max-w-[1500px]">
        <Sidebar active={active} onSelect={setActive} />
        <main className="min-w-0 flex-1 px-6 py-8 md:px-10">
          <MobileTabs active={active} onSelect={setActive} />
          <div className="mt-6 space-y-12 lg:mt-0">
            {active === "command" && <CommandCenter />}
            {active === "crm" && <CrmSection />}
            {active === "content" && <ContentWorkbench />}
            {active === "finance" && <FinancialWorkbench />}
          </div>
        </main>
      </div>
    </div>
  );
}

function CrmSection() {
  return (
    <section className="space-y-6">
      <div>
        <div className="text-[11px] uppercase tracking-[0.22em] text-muted-foreground">
          CRM Pipeline
        </div>
        <h2 className="mt-2 font-display text-2xl font-semibold tracking-tight">
          Polymorphic intake & pipeline
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Form fields, columns, and card schema all adapt to the active profile.
        </p>
      </div>

      <SavedRecordsPanel />

      <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
        <IntakeForm />
        <CrmPipeline />
      </div>
    </section>
  );
}

function MobileTabs({
  active, onSelect,
}: { active: SectionId; onSelect: (id: SectionId) => void }) {
  const items: { id: SectionId; label: string }[] = [
    { id: "command", label: "Command" },
    { id: "crm", label: "CRM" },
    { id: "content", label: "Content" },
    { id: "finance", label: "Finance" },
  ];
  return (
    <div className="flex gap-1 rounded-lg border border-border/60 bg-surface-2 p-1 lg:hidden">
      {items.map((it) => (
        <button
          key={it.id}
          type="button"
          onClick={() => onSelect(it.id)}
          className={
            "flex-1 rounded-md px-3 py-1.5 text-sm font-medium transition " +
            (it.id === active
              ? "bg-accent-dynamic text-[color:var(--accent-foreground)]"
              : "text-muted-foreground hover:text-foreground")
          }
        >
          {it.label}
        </button>
      ))}
    </div>
  );
}
