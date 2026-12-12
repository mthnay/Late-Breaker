/** Shared contact-form validation, used by both the form and the API. */

export const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Topics that are always offered besides the active programs. */
export const FIXED_TOPICS = ["sponsorship", "press", "other"] as const;
export const isFixedTopic = (v: string) => (FIXED_TOPICS as readonly string[]).includes(v);

export type ContactInput = {
  name: string;
  email: string;
  phone?: string;
  company?: string;
  /** A program slug or one of FIXED_TOPICS. */
  service: string;
  /** Vehicle, experience level, number of participants… */
  details?: string;
  message: string;
  consent: boolean;
  locale?: string;
  /** Honeypot: must stay empty. */
  website?: string;
};

export type ContactField = "name" | "email" | "phone" | "service" | "message" | "consent";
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
    phone: str(r.phone) || undefined,
    company: str(r.company).slice(0, 120) || undefined,
    service: str(r.service),
    details: str(r.details).slice(0, 300) || undefined,
    message: str(r.message),
    consent: r.consent === true || r.consent === "on" || r.consent === "true",
    locale: str(r.locale).slice(0, 5) || undefined,
    website: str(r.website) || undefined,
  };

  const errors: ContactErrors = {};
  if (data.name.length < 2 || data.name.length > 100) errors.name = true;
  if (!EMAIL_RE.test(data.email) || data.email.length > 254) errors.email = true;
  if (data.phone && !/^\+?[0-9 ()-]{7,20}$/.test(data.phone)) errors.phone = true;
  // Whether the service exists is checked against the database in the API.
  if (!SLUG_RE.test(data.service) || data.service.length > 60) errors.service = true;
  if (data.message.length < 10 || data.message.length > 5000) errors.message = true;
  if (!data.consent) errors.consent = true;

  return { data, errors };
}
