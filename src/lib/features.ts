/**
 * Motorcycle racing is switched off for now: the public site covers cars / F1 only.
 * While false, motorcycle events, team members, followed athletes and standings are left out of
 * the public pages (they stay in the database and in the admin lists), the Riders page and the
 * MotoGP live data are hidden, and the admin forms offer only the car options.
 * Set to true to bring them back (texts and the home page scene would need updating too).
 */
export const MOTO_ENABLED = false;

/** Whether something of this discipline ("moto", "auto" or "both") is shown on the public site. */
export const showDiscipline = (discipline: string) => MOTO_ENABLED || discipline !== "moto";
