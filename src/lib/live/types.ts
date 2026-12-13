/** Common shape for live series data, whatever the source. All dates are ISO strings. */

export type LiveSeriesId = "f1" | "motogp";

/** Language-neutral session keys; the dictionary turns them into labels. */
export type LiveSessionKey = "fp1" | "fp2" | "fp3" | "practice" | "sq" | "q1" | "q2" | "q" | "sprint" | "warmup" | "race";

export type LiveSession = { key: LiveSessionKey; start: string; end: string };

export type LiveRace = {
  id: string;
  round: number;
  name: string;
  circuit: string;
  /** The data source's circuit id (F1 only), for the circuit pages. */
  circuitId?: string;
  place: string;
  /** ISO 3166 two-letter code, or "" if unknown. */
  country: string;
  start: string;
  end: string;
  sessions: LiveSession[];
  winner: string | null;
  /** Second and third place, once the race is over (F1 only; [] when unknown). */
  podium: string[];
};

export type LiveStanding = { pos: number; name: string; team: string; points: number; wins: number | null; number: number | null; country: string };

export type LiveResultRow = { pos: number | null; name: string; team: string; time: string; points: number; number: number | null };

export type LiveResult = { name: string; date: string; rows: LiveResultRow[] };

export type LiveCategory = { id: string; name: string; riders: LiveStanding[] };

export type LiveSeries = {
  id: LiveSeriesId;
  /** Season of the calendar shown (may already be next year's). */
  calendarSeason: number;
  races: LiveRace[];
  /** Season the standings and last result belong to. */
  standingsSeason: number;
  drivers: LiveStanding[];
  teams: LiveStanding[];
  /** Extra classes (Moto2, Moto3) where the source has them. */
  categories: LiveCategory[];
  last: LiveResult | null;
  fetchedAt: string;
  source: { name: string; url: string };
};
