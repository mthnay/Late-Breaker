/** Shared contact-form validation, used by both the form and the API. */

export const SERVICE_SLUGS = [
  "web-development",
  "e-commerce",
  "api-development",
  "cloud-hosting",
  "seo-performance",
  "maintenance",
  "other",
] as const;

export type ContactInput = {
  name: string;
  email: string;
  company?: string;
  service: string;
  budget?: string;
  message: string;
  consent: boolean;
  locale?: string;
  /** Honeypot: must stay empty. */
  website?: string;
};

export type ContactField = "name" | "email" | "service" | "message" | "consent";
export type ContactErrors = Partial<Record<ContactField, true>>;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");

export function parseContact(raw: unknown): {
  data: ContactInput;
  errors: ContactErrors;
} {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const data: ContactInput = {
    name: str(r.name),
    email: str(r.email).toLowerCase(),
    company: str(r.company).slice(0, 120) || undefined,
    service: str(r.service),
    budget: str(r.budget).slice(0, 60) || undefined,
    message: str(r.message),
    consent: r.consent === true || r.consent === "on" || r.consent === "true",
    locale: str(r.locale).slice(0, 5) || undefined,
    website: str(r.website) || undefined,
  };

  const errors: ContactErrors = {};
  if (data.name.length < 2 || data.name.length > 100) errors.name = true;
  if (!EMAIL_RE.test(data.email) || data.email.length > 254) errors.email = true;
  if (!(SERVICE_SLUGS as readonly string[]).includes(data.service)) errors.service = true;
  if (data.message.length < 10 || data.message.length > 5000) errors.message = true;
  if (!data.consent) errors.consent = true;

  return { data, errors };
}
