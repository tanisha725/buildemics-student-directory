export type DashboardStatus =
  | "NOT_STARTED"
  | "AWAITING_GENERATION"
  | "DRAFT"
  | "READY_TO_PUBLISH"
  | "PUBLISHED";

export type StatusInput = {
  hasSources: boolean; // resume or at least one source project
  aiGeneratedAt: Date | null;
  name: string;
  headline: string | null;
  bio: string | null;
  skills: string[];
  researchInterests: string[];
  consentGiven: boolean;
  status: "DRAFT" | "PUBLISHED";
};

export const STATUS_LABELS: Record<DashboardStatus, string> = {
  NOT_STARTED: "Not started",
  AWAITING_GENERATION: "Awaiting AI generation",
  DRAFT: "Draft",
  READY_TO_PUBLISH: "Ready to publish",
  PUBLISHED: "Published",
};

function hasContent(p: StatusInput) {
  return Boolean(p.headline || p.bio);
}

/** Reasons the profile cannot be published yet (empty = publishable). */
export function getPublishBlockers(p: StatusInput): string[] {
  const blockers: string[] = [];
  if (!p.consentGiven) blockers.push("Turn on “Show my profile in the Buildemics public directory”.");
  if (p.name.trim().length < 2) blockers.push("Add your name.");
  if (!p.headline) blockers.push("Add a headline.");
  if (!p.bio) blockers.push("Add a short introduction.");
  if (p.skills.length === 0 && p.researchInterests.length === 0)
    blockers.push("Add at least one skill or research interest.");
  return blockers;
}

/** True only when the profile is visible to the public. */
export function isPubliclyVisible(p: Pick<StatusInput, "consentGiven" | "status">): boolean {
  return p.consentGiven && p.status === "PUBLISHED";
}

export function getDashboardStatus(p: StatusInput): DashboardStatus {
  if (isPubliclyVisible(p)) return "PUBLISHED";
  if (!hasContent(p) && !p.aiGeneratedAt) {
    return p.hasSources ? "AWAITING_GENERATION" : "NOT_STARTED";
  }
  return getPublishBlockers(p).length === 0 ? "READY_TO_PUBLISH" : "DRAFT";
}
