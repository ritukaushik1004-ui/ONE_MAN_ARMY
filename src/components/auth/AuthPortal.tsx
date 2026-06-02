import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAuth, type BusinessProfile } from "./AuthProvider";

const BUSINESS_TYPES: { value: BusinessProfile; label: string }[] = [
  { value: "therapist", label: "Therapist" },
  { value: "service_provider", label: "Service Provider" },
  { value: "coach_consultant", label: "Coach / Consultant" },
];

const signInSchema = z.object({
  email: z.string().trim().email("Enter a valid email"),
  password: z.string().min(1, "Password is required"),
});

const signUpSchema = z
  .object({
    email: z.string().trim().email("Enter a valid email"),
    password: z.string().min(8, "Minimum 8 characters"),
    confirm: z.string(),
    business_type: z.enum(["therapist", "service_provider", "coach_consultant"]),
  })
  .refine((d) => d.password === d.confirm, {
    path: ["confirm"],
    message: "Passwords do not match",
  });

type Mode = "signin" | "signup";

export function AuthPortal() {
  const [mode, setMode] = useState<Mode>("signin");

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-10">
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,rgba(99,102,241,0.10),transparent_60%)]" />
      <Card className="w-full max-w-md border-border/60 bg-card/80 p-8 shadow-2xl backdrop-blur">
        <div className="text-center">
          <div className="mx-auto mb-3 h-9 w-9 rounded-lg bg-surface-2 ring-1 ring-border/60">
            <span className="block h-full w-full scale-[0.55] rounded-md bg-accent-dynamic" />
          </div>
          <h1 className="font-display text-2xl font-semibold tracking-tight">Ghost COO Login</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Your background AI ops engine — sign in to continue.
          </p>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-1 rounded-lg border border-border/60 bg-surface-2 p-1">
          <TabBtn active={mode === "signin"} onClick={() => setMode("signin")}>
            Sign In
          </TabBtn>
          <TabBtn active={mode === "signup"} onClick={() => setMode("signup")}>
            Create New Account
          </TabBtn>
        </div>

        <div className="mt-6">{mode === "signin" ? <SignInForm /> : <SignUpForm />}</div>
      </Card>
    </div>
  );
}

function TabBtn({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={
        "rounded-md px-3 py-2 text-sm font-medium transition " +
        (active
          ? "bg-accent-dynamic text-[color:var(--accent-foreground)]"
          : "text-muted-foreground hover:text-foreground")
      }
    >
      {children}
    </button>
  );
}

function SignInForm() {
  const { signIn } = useAuth();
  const [submitting, setSubmitting] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<z.infer<typeof signInSchema>>({ resolver: zodResolver(signInSchema) });

  const onSubmit = handleSubmit(async (values) => {
    setSubmitting(true);
    try {
      await signIn(values.email, values.password);
    } catch (e) {
      toast.error("Could not sign in", { description: (e as Error).message });
    } finally {
      setSubmitting(false);
    }
  });

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <Field label="Email" error={errors.email?.message}>
        <Input type="email" autoComplete="email" {...register("email")} />
      </Field>
      <Field label="Password" error={errors.password?.message}>
        <Input type="password" autoComplete="current-password" {...register("password")} />
      </Field>
      <div className="flex justify-end -mt-1">
        <button
          type="button"
          onClick={() => setForgotOpen(true)}
          className="text-xs font-medium text-muted-foreground transition hover:text-foreground"
        >
          Forgot password?
        </button>
      </div>
      <SubmitBtn submitting={submitting}>Sign In</SubmitBtn>
      <ForgotPasswordDialog open={forgotOpen} onOpenChange={setForgotOpen} />
    </form>
  );
}

function ForgotPasswordDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const { resetPassword } = useAuth();
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = z.string().trim().email().safeParse(email);
    if (!parsed.success) {
      toast.error("Enter a valid email");
      return;
    }
    setSubmitting(true);
    try {
      await resetPassword(parsed.data);
      toast.success("Reset link sent", {
        description: "Check your inbox for password reset instructions.",
      });
      onOpenChange(false);
      setEmail("");
    } catch (err) {
      toast.error("Could not send reset email", {
        description: (err as Error).message,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Reset your password</DialogTitle>
          <DialogDescription>
            We'll email you a secure link to set a new password.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-muted-foreground">Email</Label>
            <Input
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <DialogFooter>
            <Button
              type="submit"
              disabled={submitting}
              className="w-full bg-accent-dynamic font-medium text-[color:var(--accent-foreground)] hover:opacity-90"
            >
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : "Send reset link"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function SignUpForm() {
  const { signUp } = useAuth();
  const [submitting, setSubmitting] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<z.infer<typeof signUpSchema>>({ resolver: zodResolver(signUpSchema) });

  const onSubmit = handleSubmit(async (values) => {
    setSubmitting(true);
    try {
      await signUp(values.email, values.password, values.business_type);
      toast.success("Account created", { description: "Signing you in…" });
    } catch (e) {
      toast.error("Could not create account", { description: (e as Error).message });
    } finally {
      setSubmitting(false);
    }
  });

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <Field label="Email" error={errors.email?.message}>
        <Input type="email" autoComplete="email" {...register("email")} />
      </Field>
      <Field label="Password" error={errors.password?.message}>
        <Input type="password" autoComplete="new-password" {...register("password")} />
      </Field>
      <Field label="Confirm Password" error={errors.confirm?.message}>
        <Input type="password" autoComplete="new-password" {...register("confirm")} />
      </Field>
      <Field label="Business Type" error={errors.business_type?.message}>
        <select
          {...register("business_type")}
          className="h-10 w-full rounded-md border border-border/60 bg-surface-2 px-3 text-sm text-foreground outline-none ring-accent-dynamic transition focus:ring-2"
        >
          <option value="" disabled>Select your workspace…</option>
          {BUSINESS_TYPES.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>
      </Field>
      <SubmitBtn submitting={submitting}>Create Account</SubmitBtn>
    </form>
  );
}

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs font-medium text-muted-foreground">{label}</Label>
      {children}
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}

function SubmitBtn({
  submitting,
  children,
}: {
  submitting: boolean;
  children: React.ReactNode;
}) {
  return (
    <Button
      type="submit"
      disabled={submitting}
      className="w-full bg-accent-dynamic font-medium text-[color:var(--accent-foreground)] hover:opacity-90"
    >
      {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : children}
    </Button>
  );
}
