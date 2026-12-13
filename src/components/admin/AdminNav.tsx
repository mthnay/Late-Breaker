"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";

export type NavGroup = { title: string | null; links: { href: string; label: string }[] };

/**
 * Panel menu in groups, with the open page highlighted. On phones it folds into a "Menü" button.
 * The most specific link wins, so /admin/news/12 lights up "Haberler" and not "Özet".
 */
export default function AdminNav({ groups, footer }: { groups: NavGroup[]; footer: ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [seen, setSeen] = useState(pathname);
  if (seen !== pathname) {
    setSeen(pathname);
    setOpen(false);
  }
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const all = groups.flatMap((g) => g.links.map((l) => l.href));
  const matches = (href: string) => pathname === href || (href !== "/admin" && pathname.startsWith(`${href}/`));
  const active = (href: string) => matches(href) && !all.some((h) => h.length > href.length && matches(h));
  const current = groups.flatMap((g) => g.links).find((l) => active(l.href));

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="admin-nav"
        className="mx-3 mb-3 flex w-[calc(100%-1.5rem)] items-center justify-between rounded-lg px-3 py-2 text-sm ring-1 ring-slate-200 md:hidden"
      >
        <span>
          <span className="text-slate-500">Menü · </span>
          <span className="font-medium">{current?.label ?? "Yönetim"}</span>
        </span>
        <span aria-hidden className={`transition ${open ? "rotate-180" : ""}`}>
          ▾
        </span>
      </button>
      <nav id="admin-nav" aria-label="Yönetim" className={`${open ? "block" : "hidden"} px-3 pb-4 text-sm md:block`}>
        {groups.map((g) => (
          <div key={g.title ?? "top"} className="mb-3">
            {g.title && <p className="px-3 pt-2 pb-1 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">{g.title}</p>}
            <ul>
              {g.links.map((l) => (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    aria-current={active(l.href) ? "page" : undefined}
                    className="block rounded-lg px-3 py-1.5 whitespace-nowrap text-slate-700 hover:bg-slate-100 aria-[current=page]:bg-brand-50 aria-[current=page]:font-medium aria-[current=page]:text-brand-700"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
        <div className="border-t border-slate-100 pt-3">{footer}</div>
      </nav>
    </>
  );
}
