import { LogOut } from "lucide-react";
import { useWorkspace } from "@/components/workspace/WorkspaceProvider";
import { useAuth } from "@/components/auth/AuthProvider";
import { Button } from "@/components/ui/button";

export function Header() {
  const { profile } = useWorkspace();
  const { user, signOut } = useAuth();
  return (
    <header className="sticky top-0 z-30 border-b border-border/60 bg-background/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-[1500px] items-center justify-between gap-6 px-6">
        <div className="flex items-center gap-3">
          <div className="relative h-8 w-8 rounded-lg bg-surface-2 ring-1 ring-border/60">
            <span className="absolute inset-1.5 rounded-md bg-accent-dynamic" />
          </div>
          <div className="leading-tight">
            <div className="font-display text-base font-semibold tracking-tight">Ghost COO</div>
            <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
              Adaptive SaaS Engine · {profile.shortName}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="hidden text-right md:block">
            <div className="text-xs font-medium text-foreground">{user?.email}</div>
            <div className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
              {profile.shortName} workspace
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => signOut()}
            className="gap-1.5 border-border/60 bg-surface-2"
          >
            <LogOut className="h-3.5 w-3.5" /> Sign out
          </Button>
        </div>
      </div>
    </header>
  );
}
