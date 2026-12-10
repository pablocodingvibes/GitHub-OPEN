import { hex, type Design, type Yarn } from "./sweater";

export const MAX_NAME_LENGTH = 50;
export const MAX_MESSAGE_LENGTH = 280;

// Rate limit: one submission per IP per 60 seconds (in-memory tracker).
const submissionTimes = new Map<string, number>();
const RATE_LIMIT_WINDOW_MS = 60_000;

export function checkRateLimit(ip: string): { allowed: boolean; retryAfter?: number } {
  const now = Date.now();
  const last = submissionTimes.get(ip);
  if (last && now - last < RATE_LIMIT_WINDOW_MS) {
    return { allowed: false, retryAfter: RATE_LIMIT_WINDOW_MS - (now - last) };
  }
  submissionTimes.set(ip, now);
  return { allowed: true };
}

export type SweaterWallSubmission = {
  id: string;
  createdAt: string; // ISO 8601
  design: Design;
  name?: string;
  message?: string;
};

export type PublishedSweater = {
  id: string;
  createdAt: string;
  name?: string;
  message?: string;
  // Rendered PNG data URL for fast gallery display without re-rendering
  previewUrl?: string;
};

export function validateName(value: string | undefined): string | undefined {
  if (!value || !value.trim()) return undefined;
  const trimmed = value.trim();
  if (trimmed.length > MAX_NAME_LENGTH) {
    throw new Error(`Name must be ${MAX_NAME_LENGTH} characters or fewer.`);
  }
  // Strip HTML-ish characters to prevent injection
  if (/[<>&"'\/]/.test(trimmed)) {
    throw new Error("Name contains invalid characters.");
  }
  return trimmed;
}

export function validateMessage(value: string | undefined): string | undefined {
  if (!value || !value.trim()) return undefined;
  const trimmed = value.trim();
  if (trimmed.length > MAX_MESSAGE_LENGTH) {
    throw new Error(`Message must be ${MAX_MESSAGE_LENGTH} characters or fewer.`);
  }
  if (/<script|javascript:|on\w+=/i.test(trimmed)) {
    throw new Error("Message contains invalid content.");
  }
  return trimmed;
}

export function sanitizeForHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

export function submissionToSweater(
  design: Design,
  name?: string,
  message?: string
): SweaterWallSubmission {
  return {
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
    design,
    name: name ? validateName(name) : undefined,
    message: message ? validateMessage(message) : undefined,
  };
}

export function formatPublishedDate(isoString: string): string {
  const date = new Date(isoString);
  return date.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function getYarnColor(yarn: Yarn): string {
  return hex(yarn);
}