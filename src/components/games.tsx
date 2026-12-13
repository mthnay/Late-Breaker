"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import type { Locale } from "@/i18n/config";
import { teamColor } from "@/lib/f1-teams";
import { quizResult, type Quiz } from "@/lib/quiz";

/* The fun corner: "Which F1 driver are you?" (answered once per browser) and the start-lights reaction game. */

const fill = (s: string, vars: Record<string, string | number>) =>
  s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ""));

function useStored(key: string) {
  const subscribe = useCallback(
    (cb: () => void) => {
      const on = (e: Event) =>
        (e instanceof StorageEvent
          ? e.key === key
          : (e as CustomEvent).detail === key) && cb();
      window.addEventListener("storage", on);
      window.addEventListener("lb-store", on);
      return () => {
        window.removeEventListener("storage", on);
        window.removeEventListener("lb-store", on);
      };
    },
    [key],
  );
  const value = useSyncExternalStore(
    subscribe,
    () => {
      try {
        return localStorage.getItem(key);
      } catch {
        return null;
      }
    },
    () => null,
  );
  const set = useCallback(
    (v: string) => {
      try {
        localStorage.setItem(key, v);
      } catch {}
      window.dispatchEvent(new CustomEvent("lb-store", { detail: key }));
    },
    [key],
  );
  return [value, set] as const;
}

/* ---------- Which F1 driver are you? ---------- */

export type QuizLabels = {
  title: string;
  intro: string;
  start: string;
  question: string;
  resultEyebrow: string;
  resultNote: string;
  seeDriver: string;
};

export const QUIZ_KEY = "lb-quiz";

export function DriverQuiz({
  lang,
  labels,
  quiz,
}: {
  lang: Locale;
  labels: QuizLabels;
  quiz: Quiz;
}) {
  const [saved, save] = useStored(QUIZ_KEY);
  const [step, setStep] = useState<number | null>(null);
  const [choices, setChoices] = useState<number[]>([]);
  const result = quiz.drivers.find((d) => d.id === saved);

  if (result) {
    return (
      <div
        data-quiz-result
        style={{ "--team": teamColor(result.team) } as React.CSSProperties}
        className="relative overflow-hidden border border-white/10 bg-carbon-900 p-6 sm:p-10"
      >
        <span
          className="absolute inset-y-0 left-0 w-1.5 bg-(--team)"
          aria-hidden
        />
        <p className="text-xs font-bold tracking-[0.2em] text-white/50 uppercase">
          {labels.resultEyebrow}
        </p>
        <p lang="en" className="display mt-3 text-5xl sm:text-6xl">
          {result.name}
        </p>
        <p className="mt-5 max-w-2xl text-lg leading-8 text-white/80">
          {result.blurb[lang]}
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-5">
          <Link href={`/${lang}/f1/drivers/${result.id}`} className="btn-race">
            {labels.seeDriver}
          </Link>
          <p className="text-xs text-white/45">{labels.resultNote}</p>
        </div>
      </div>
    );
  }

  if (step === null) {
    return (
      <div className="border border-white/10 bg-carbon-900 p-6 sm:p-10">
        <p className="max-w-2xl leading-7 text-white/75">{labels.intro}</p>
        <button
          type="button"
          className="btn-race mt-8"
          onClick={() => setStep(0)}
        >
          {labels.start}
        </button>
      </div>
    );
  }

  const questions = quiz.questions;
  const q = questions[step];
  const pick = (i: number) => {
    const next = [...choices, i];
    if (next.length === questions.length) {
      const r = quizResult(quiz, next);
      if (r) save(r.id);
    }
    else {
      setChoices(next);
      setStep(step + 1);
    }
  };
  return (
    <div className="border border-white/10 bg-carbon-900 p-6 sm:p-10">
      <div className="flex items-center gap-4">
        <p className="text-xs font-bold tracking-[0.2em] text-white/50 uppercase">
          {fill(labels.question, { n: step + 1, total: questions.length })}
        </p>
        <div className="h-1 flex-1 bg-white/10" aria-hidden>
          <div
            className="h-full bg-brand-600 transition-[width] duration-500"
            style={{ width: `${(step / questions.length) * 100}%` }}
          />
        </div>
      </div>
      <fieldset key={step} className="quiz-step mt-6">
        <legend className="text-2xl font-semibold text-white">
          {q.q[lang]}
        </legend>
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {q.answers.map((a, i) => (
            <button
              key={i}
              type="button"
              onClick={() => pick(i)}
              className="border border-white/10 bg-white/[0.03] p-4 text-left text-white/85 transition hover:border-brand-600 hover:bg-brand-600/10 focus-visible:border-brand-600"
            >
              {a.text[lang]}
            </button>
          ))}
        </div>
      </fieldset>
    </div>
  );
}

/* ---------- Start lights reaction game ---------- */

export type ReactionLabels = {
  title: string;
  intro: string;
  tapToStart: string;
  wait: string;
  go: string;
  jumpStart: string;
  yourTime: string;
  best: string;
  again: string;
  verdictPro: string;
  verdictGood: string;
  verdictSlow: string;
};

type Phase =
  | { kind: "idle" }
  | { kind: "lights"; lit: number }
  | { kind: "hold" }
  | { kind: "go"; at: number }
  | { kind: "done"; ms: number }
  | { kind: "jump" };

export const REACTION_KEY = "lb-reaction-best";

export function ReactionGame({ labels }: { labels: ReactionLabels }) {
  const [phase, setPhaseState] = useState<Phase>({ kind: "idle" });
  // The ref is the source of truth for input handling, so a press right after a change is judged correctly.
  const phaseRef = useRef<Phase>(phase);
  const setPhase = useCallback((p: Phase) => {
    phaseRef.current = p;
    setPhaseState(p);
  }, []);
  const [best, saveBest] = useStored(REACTION_KEY);
  const timers = useRef<number[]>([]);
  const clear = () => {
    timers.current.forEach((t) => clearTimeout(t));
    timers.current = [];
  };
  useEffect(() => clear, []);

  const start = useCallback(() => {
    clear();
    setPhase({ kind: "lights", lit: 0 });
    for (let i = 1; i <= 5; i++)
      timers.current.push(
        window.setTimeout(() => setPhase({ kind: "lights", lit: i }), i * 1000),
      );
    // After the fifth light, a random hold of 0.2–3 s, like the real start procedure.
    const out = 5000 + 200 + Math.random() * 2800;
    timers.current.push(
      window.setTimeout(() => setPhase({ kind: "hold" }), 5000),
    );
    timers.current.push(
      window.setTimeout(
        () => setPhase({ kind: "go", at: performance.now() }),
        out,
      ),
    );
  }, [setPhase]);

  const press = useCallback(() => {
    const p = phaseRef.current;
    if (p.kind === "idle" || p.kind === "done" || p.kind === "jump")
      return start();
    if (p.kind === "go") {
      const ms = Math.round(performance.now() - p.at);
      const prev = Number(best);
      if (!prev || ms < prev) saveBest(String(ms));
      return setPhase({ kind: "done", ms });
    }
    clear();
    setPhase({ kind: "jump" });
  }, [start, best, saveBest, setPhase]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== "Space" || e.repeat) return;
      const el = document.activeElement;
      if (el && el !== document.body && !(el as HTMLElement).dataset.reaction)
        return;
      e.preventDefault();
      press();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [press]);

  const lit =
    phase.kind === "lights" ? phase.lit : phase.kind === "hold" ? 5 : 0;
  const verdict = (ms: number) =>
    ms < 250
      ? labels.verdictPro
      : ms < 350
        ? labels.verdictGood
        : labels.verdictSlow;
  const status =
    phase.kind === "idle"
      ? labels.tapToStart
      : phase.kind === "lights" || phase.kind === "hold"
        ? labels.wait
        : phase.kind === "go"
          ? labels.go
          : phase.kind === "jump"
            ? labels.jumpStart
            : `${fill(labels.yourTime, { ms: (phase.ms / 1000).toFixed(3) })} · ${verdict(phase.ms)}`;

  return (
    <div className="border border-white/10 bg-carbon-900 p-6 sm:p-10">
      <button
        type="button"
        data-reaction="1"
        onPointerDown={(e) => {
          e.preventDefault();
          press();
        }}
        onKeyDown={(e) => e.key === "Enter" && press()}
        className="block w-full touch-manipulation select-none"
        aria-describedby="reaction-status"
      >
        <span
          className="mx-auto grid max-w-xl grid-cols-5 gap-2 rounded-md bg-black p-3 sm:gap-4 sm:p-5"
          aria-hidden
        >
          {[0, 1, 2, 3, 4].map((i) => (
            <span
              key={i}
              className="grid gap-2 rounded bg-carbon-800 p-2 sm:gap-3 sm:p-3"
            >
              {[0, 1].map((r) => (
                <span
                  key={r}
                  data-light={i < lit ? "on" : "off"}
                  className={`aspect-square rounded-full transition-colors duration-75 ${i < lit ? "bg-[#ff1a1a] shadow-[0_0_24px_#ff1a1a]" : "bg-[#2a0d0d]"}`}
                />
              ))}
            </span>
          ))}
        </span>
        <span
          id="reaction-status"
          role="status"
          className={`mt-6 block text-center text-xl font-semibold ${phase.kind === "jump" ? "text-amber-300" : phase.kind === "go" ? "text-emerald-300" : "text-white"}`}
        >
          {status}
        </span>
      </button>
      <p className="mt-4 text-center text-sm text-white/50">
        {best
          ? fill(labels.best, { ms: (Number(best) / 1000).toFixed(3) })
          : labels.intro}
        {(phase.kind === "done" || phase.kind === "jump") && (
          <span className="ml-2 text-white/70">· {labels.again}</span>
        )}
      </p>
    </div>
  );
}
