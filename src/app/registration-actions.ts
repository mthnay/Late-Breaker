"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { EMAIL_RE } from "@/lib/newsletter";
import { rateLimit } from "@/lib/rate-limit";
import { notifyNewRegistration, sendRegistrationMail } from "@/lib/registration-mail";
import { isExperience, register, type RegistrationInput } from "@/lib/registrations";

export type RegisterField = "name" | "email" | "phone" | "emergency" | "consent";
export type RegisterState = {
  errors?: Partial<Record<RegisterField, true>>;
  status?: "closed" | "limited" | "error" | "duplicate";
  values?: Partial<Record<string, string>>;
};

const PHONE_RE = /^\+?[0-9 ()-]{7,20}$/;
const str = (fd: FormData, key: string, max: number) => String(fd.get(key) ?? "").trim().slice(0, max);

export async function registerAction(_prev: RegisterState, fd: FormData): Promise<RegisterState> {
  const lang = fd.get("lang") === "en" ? "en" : "tr";
  const eventId = Number(fd.get("event_id"));
  const experience = String(fd.get("experience") ?? "");
  const input: RegistrationInput = {
    name: str(fd, "name", 120),
    email: str(fd, "email", 254).toLowerCase(),
    phone: str(fd, "phone", 30),
    vehicle: str(fd, "vehicle", 160),
    experience: isExperience(experience) ? experience : "beginner",
    emergency_name: str(fd, "emergency_name", 120),
    emergency_phone: str(fd, "emergency_phone", 30),
    notes: str(fd, "notes", 1000),
  };
  const values = { ...input };

  // Honeypot: bots fill every field.
  if (String(fd.get("website") ?? "")) return { status: "error", values };

  const errors: RegisterState["errors"] = {};
  if (input.name.length < 3 || !input.name.includes(" ")) errors.name = true;
  if (!EMAIL_RE.test(input.email)) errors.email = true;
  if (!PHONE_RE.test(input.phone)) errors.phone = true;
  if (input.emergency_name.length < 2 || !PHONE_RE.test(input.emergency_phone)) errors.emergency = true;
  if (fd.get("consent") !== "on" || fd.get("rules") !== "on") errors.consent = true;
  if (Object.keys(errors).length) return { errors, values };
  if (!Number.isInteger(eventId)) return { status: "error", values };

  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0].trim() || h.get("x-real-ip") || "unknown";
  if (!rateLimit(`register:${ip}`, 5).ok) return { status: "limited", values };

  let token: string;
  try {
    const result = await register(eventId, input, lang);
    if (!result.ok) return { status: "closed", values };
    if (!result.created) {
      // Same e-mail again: send their link to the inbox instead of showing someone else's registration.
      await sendRegistrationMail(result.registration, "received");
      return { status: "duplicate" };
    }
    token = result.registration.token;
    await Promise.all([sendRegistrationMail(result.registration, "received"), notifyNewRegistration(result.registration)]);
  } catch (err) {
    console.error("[register] could not save", err);
    return { status: "error", values };
  }
  redirect(`/${lang}/registration/${token}?new=1`);
}
