"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { PICKABLE_TEAMS, TEAM_STORAGE_KEY } from "@/lib/f1-teams";
import { TeamCar } from "./team-car";

/*
 * "My team": the visitor picks an F1 team once; the site takes on its colours and puts its news first.
 * Stored only in this browser (localStorage). "none" means they chose not to pick, so we do not ask again.
 */

const OPEN_EVENT = "lb-team-open";
const CHANGE_EVENT = "lb-team-change";

function read() {
  try {
    return localStorage.getItem(TEAM_STORAGE_KEY);
  } catch {
    return null;
  }
}
const subscribe = (cb: () => void) => {
  window.addEventListener(CHANGE_EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(CHANGE_EVENT, cb);
    window.removeEventListener("storage", cb);
  };
};

/** The chosen team id, null if none (and on the server). */
export function useMyTeam() {
  const v = useSyncExternalStore(subscribe, read, () => null);
  return v && v !== "none" ? v : null;
}

export function applyTeam(id: string | null) {
  const root = document.documentElement;
  const t = PICKABLE_TEAMS.find((x) => x.id === id);
  try {
    localStorage.setItem(TEAM_STORAGE_KEY, t ? t.id : "none");
  } catch {}
  if (t) {
    root.dataset.team = t.id;
    root.style.setProperty("--team-accent", t.accent);
    root.style.setProperty("--team-deep", t.deep);
    root.style.setProperty("--team-second", t.second);
  } else {
    delete root.dataset.team;
    root.style.removeProperty("--team-accent");
    root.style.removeProperty("--team-deep");
    root.style.removeProperty("--team-second");
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

/** Inline script for <head>: applies a saved team before the first paint (no flash of the default red). */
export const TEAM_SCRIPT = `try{var t=localStorage.getItem(${JSON.stringify(TEAM_STORAGE_KEY)}),m=${JSON.stringify(
  Object.fromEntries(PICKABLE_TEAMS.map((x) => [x.id, [x.accent, x.deep, x.second]])),
)}[t];if(m){var d=document.documentElement;d.dataset.team=t;d.style.setProperty("--team-accent",m[0]);d.style.setProperty("--team-deep",m[1]);d.style.setProperty("--team-second",m[2])}}catch(e){}`;

export type TeamPickerLabels = { title: string; text: string; skip: string; reset: string; close: string; note: string };

/** The dialog. Opens by itself on a first visit (not in the panel), and whenever a TeamPickerButton is pressed. */
export function TeamPicker({ labels }: { labels: TeamPickerLabels }) {
  const ref = useRef<HTMLDialogElement>(null);
  const mine = useMyTeam();
  // The team under the pointer (or keyboard focus): the car in the dialog wears its colours as a preview.
  const [hover, setHover] = useState<string | null>(null);
  const preview = PICKABLE_TEAMS.find((t) => t.id === hover);

  useEffect(() => {
    const open = () => ref.current?.showModal();
    window.addEventListener(OPEN_EVENT, open);
    let timer: ReturnType<typeof setTimeout> | undefined;
    if (read() === null && !navigator.webdriver) {
      // Let the start lights and the first screen settle before asking.
      timer = setTimeout(open, document.documentElement.classList.contains("intro") ? 5200 : 1800);
    }
    return () => {
      window.removeEventListener(OPEN_EVENT, open);
      clearTimeout(timer);
    };
  }, []);

  const choose = (id: string | null) => {
    applyTeam(id);
    ref.current?.close();
  };

  return (
    <dialog
      ref={ref}
      aria-labelledby="team-picker-title"
      onClose={() => {
        if (read() === null) applyTeam(null);
      }}
      className="m-auto w-[min(40rem,calc(100%-2rem))] bg-carbon-800 p-0 text-white ring-1 ring-white/10 backdrop:bg-black/70 backdrop:backdrop-blur-sm"
    >
      <div className="p-6 sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <h2 id="team-picker-title" className="display text-4xl">
            {labels.title}
          </h2>
          <button type="button" onClick={() => ref.current?.close()} className="-m-2 p-2 text-white/60 hover:text-white" aria-label={labels.close}>
            ✕
          </button>
        </div>
        <p className="mt-2 text-white/65">{labels.text}</p>
        <TeamCar className="mx-auto mt-5 w-full max-w-md" paint={preview?.accent} />
        <ul className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-3" onMouseLeave={() => setHover(null)} onBlur={() => setHover(null)}>
          {PICKABLE_TEAMS.map((t) => (
            <li key={t.id}>
              <button
                type="button"
                onClick={() => choose(t.id)}
                onMouseEnter={() => setHover(t.id)}
                onFocus={() => setHover(t.id)}
                aria-pressed={mine === t.id}
                style={{ "--c": t.accent } as React.CSSProperties}
                className="flex w-full items-center gap-3 border border-white/10 px-3 py-3 text-left text-sm font-semibold transition hover:border-(--c) aria-pressed:border-(--c) aria-pressed:bg-white/[0.06]"
              >
                <span className="h-6 w-2 shrink-0 -skew-x-12 bg-(--c)" aria-hidden />
                {t.name}
              </button>
            </li>
          ))}
        </ul>
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 text-sm">
          <p className="text-xs text-white/40">{labels.note}</p>
          <button type="button" onClick={() => choose(null)} className="text-white/60 underline underline-offset-4 hover:text-white">
            {mine ? labels.reset : labels.skip}
          </button>
        </div>
      </div>
    </dialog>
  );
}

/** A button anywhere on the site that opens the picker. */
export function TeamPickerButton({ children, className = "" }: { children: ReactNode; className?: string }) {
  const mine = useMyTeam();
  const team = PICKABLE_TEAMS.find((t) => t.id === mine);
  return (
    <button type="button" onClick={() => window.dispatchEvent(new Event(OPEN_EVENT))} className={className}>
      {team && <span className="size-2.5 -skew-x-12" style={{ background: team.accent }} aria-hidden />}
      {team ? team.name : children}
    </button>
  );
}

/** Puts children that mention the visitor's team first (headline lists). Server-rendered order stays until a team is chosen. */
export function TeamFirst({ texts, children }: { texts: string[]; children: ReactNode[] }) {
  const mine = useMyTeam();
  const team = PICKABLE_TEAMS.find((t) => t.id === mine);
  if (!team) return <>{children}</>;
  const hit = (i: number) => team.words.some((w) => texts[i].toLocaleLowerCase("en").includes(w));
  const order = children.map((_, i) => i).sort((a, b) => Number(hit(b)) - Number(hit(a)));
  return <>{order.map((i) => children[i])}</>;
}
