import {
  Activity, Users, ClipboardList, Stethoscope,
  Network, GitBranch, Clock, Bot,
  UserPlus, Layers, CalendarRange, Compass,
  type LucideIcon,
} from "lucide-react";

export type ProfileId = "therapist" | "va" | "coach";

export type IntakeField = {
  name: string;
  label: string;
  type: "text" | "textarea" | "url" | "email" | "tel";
  placeholder?: string;
};

const CONTACT_FIELDS: IntakeField[] = [
  { name: "client_email", label: "Email Address", type: "email", placeholder: "name@example.com" },
  { name: "client_phone", label: "Phone Number", type: "tel", placeholder: "+91 90000 00000" },
];

export type ProfileConfig = {
  id: ProfileId;
  name: string;
  shortName: string;
  workspaceType: string;
  tagline: string;
  icon: LucideIcon;
  metrics: { key: string; label: string; icon: LucideIcon }[];
  pipelineColumns: { id: string; label: string }[];
  intakeFields: IntakeField[];
  intakeTitle: string;
  intakeSubtitle: string;
  contentAnchorPlaceholder: string;
  contentExamples: {
    instagram: string;
    linkedin: string;
    blog: string;
  };
};

export const profileConfigs: Record<ProfileId, ProfileConfig> = {
  therapist: {
    id: "therapist",
    name: "Therapist",
    shortName: "Therapist",
    workspaceType: "therapist",
    tagline: "Clinical practice operating system",
    icon: Stethoscope,
    metrics: [
      { key: "patients", label: "Patients in pipeline", icon: Users },
      { key: "intake", label: "Awaiting intake review", icon: Activity },
      { key: "discharged", label: "Discharged total", icon: ClipboardList },
    ],
    pipelineColumns: [
      { id: "intake", label: "Intake" },
      { id: "treatment", label: "In Treatment" },
      { id: "followup", label: "Follow-Up" },
      { id: "discharged", label: "Discharged" },
    ],
    intakeTitle: "New Patient Registration",
    intakeSubtitle: "Log initial intake parameters and primary concerns.",
    intakeFields: [
      { name: "client_name", label: "Client Name", type: "text", placeholder: "e.g. Aarav Mehta" },
      ...CONTACT_FIELDS,
      { name: "client_notes", label: "Client Concerns, History & Notes", type: "textarea", placeholder: "Enter primary ailments, wellness history, symptoms, or recovery targets..." },
    ],
    contentAnchorPlaceholder:
      "e.g. The body's magnetic field shifts dramatically during chronic pain — here's what most clinicians miss…",
    contentExamples: {
      instagram:
        "Why your morning stiffness isn't 'just age' — 3 acupressure points that reset cervical flow in under 90 seconds.",
      linkedin:
        "After 1,200+ patient sessions, one pattern keeps surfacing: chronic ailments aren't isolated — they're magnetic feedback loops. Here's the framework I now use in every consultation.",
      blog:
        "The Hidden Geometry of Chronic Pain: A Practitioner's Guide to Reading the Body's Magnetic Architecture",
    },
  },
  va: {
    id: "va",
    name: "Service Provider",
    shortName: "Service Provider",
    workspaceType: "service_provider",
    tagline: "AI-native operations & integrations studio",
    icon: Bot,
    metrics: [
      { key: "smes", label: "Engagements in pipeline", icon: Network },
      { key: "discovery", label: "In discovery", icon: GitBranch },
      { key: "live", label: "Live & monitored", icon: Clock },
    ],
    pipelineColumns: [
      { id: "discovery", label: "Discovery" },
      { id: "mapping", label: "Process Mapping" },
      { id: "build", label: "Build & Test" },
      { id: "live", label: "Live & Monitored" },
    ],
    intakeTitle: "New Client Intake",
    intakeSubtitle: "Capture new lead details and project requirements.",
    intakeFields: [
      { name: "client_name", label: "Client Name", type: "text", placeholder: "e.g. Sarah Jenkins" },
      { name: "company_name", label: "Company Name", type: "text", placeholder: "e.g. Northwind Logistics" },
      ...CONTACT_FIELDS,
      { name: "client_notes", label: "Client Notes / Service Requested", type: "textarea", placeholder: "Enter client goals, project notes, or service requests here..." },
    ],
    contentAnchorPlaceholder:
      "e.g. Most SMEs don't need more software — they need fewer handoffs. Here's the audit I run in week one…",
    contentExamples: {
      instagram:
        "5 signs your ops stack is silently leaking 10+ hours a week (and the one Make.com flow that fixes it).",
      linkedin:
        "We replaced 3 SaaS tools and one full-time coordinator role with a single AI-Ops pipeline. Here's the architecture, the cost delta, and what we'd do differently.",
      blog:
        "From Spreadsheet Chaos to AI-Ops: A Field Guide for the Non-Technical Founder",
    },
  },
  coach: {
    id: "coach",
    name: "Coach / Consultant",
    shortName: "Coach",
    workspaceType: "coach_consultant",
    tagline: "Executive coaching practice & cohort engine",
    icon: Compass,
    metrics: [
      { key: "contacts", label: "Contacts in pipeline", icon: UserPlus },
      { key: "lead", label: "New leads", icon: Layers },
      { key: "alumni", label: "Alumni", icon: CalendarRange },
    ],
    pipelineColumns: [
      { id: "lead", label: "Lead" },
      { id: "discovery", label: "Discovery Call" },
      { id: "active", label: "Active Cohort" },
      { id: "alumni", label: "Alumni" },
    ],
    intakeTitle: "New Executive Intake",
    intakeSubtitle: "Scope business architecture and growth metrics.",
    intakeFields: [
      { name: "client_name", label: "Client Name", type: "text", placeholder: "e.g. Priya Raman" },
      { name: "company_name", label: "Company / Profile Name", type: "text", placeholder: "e.g. Lighthouse Ventures" },
      ...CONTACT_FIELDS,
      { name: "client_notes", label: "Business Goals & Bottlenecks / Notes", type: "textarea", placeholder: "Enter professional challenges, revenue milestones, tracking metrics, or coaching goals..." },
    ],
    contentAnchorPlaceholder:
      "e.g. The leaders I coach don't have a time problem — they have an identity problem. Here's how we unpack it…",
    contentExamples: {
      instagram:
        "The 4-question reset I run with every executive at 6am Monday — quietly the most underrated coaching tool I own.",
      linkedin:
        "After 200+ executive coaching engagements, the highest-leverage shift isn't a new framework. It's permission. Here's what that looks like in practice.",
      blog:
        "Beyond Productivity: Why Senior Operators Are Quietly Re-Architecting Their Lives — And What Comes Next",
    },
  },
};

export const profileList: ProfileConfig[] = [
  profileConfigs.therapist,
  profileConfigs.va,
  profileConfigs.coach,
];
