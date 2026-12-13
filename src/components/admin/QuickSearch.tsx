"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

/** Ctrl+K / ⌘K anywhere in the panel: a small box that opens the search page. */
export default function QuickSearch() {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [q, setQ] = useState("");
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setQ("");
        dialog.current?.showModal();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  return (
    <dialog
      ref={dialog}
      aria-label="Panelde ara"
      onClick={(e) => e.target === dialog.current && dialog.current?.close()}
      className="m-auto mt-[15vh] w-[min(36rem,calc(100%-2rem))] rounded-2xl bg-white p-0 shadow-2xl ring-1 ring-slate-200 backdrop:bg-slate-900/40"
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          dialog.current?.close();
          router.push(`/admin/search?q=${encodeURIComponent(q)}`);
        }}
        className="flex items-center gap-3 px-4"
      >
        <span aria-hidden className="text-slate-400">
          ⌕
        </span>
        <input
          autoFocus
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Haber, etkinlik, pilot, üye… ara ve Enter'a bas"
          aria-label="Aranacak metin"
          className="h-14 flex-1 bg-transparent text-base outline-none"
        />
        <kbd className="rounded bg-slate-100 px-1.5 py-0.5 text-xs text-slate-500">Esc</kbd>
      </form>
    </dialog>
  );
}
