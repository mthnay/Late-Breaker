import Link from "next/link";
import type { ReactNode } from "react";
import { deleteContentAction, toggleContentAction } from "@/app/admin/content-actions";
import ConfirmButton from "./ConfirmButton";

export type ContentListItem = {
  id: number;
  title: string;
  meta: ReactNode;
  imageId?: string | null;
  active: boolean;
  badges?: string[];
};

/** Admin header with a "new" button, plus a list with publish/hide, edit and delete. */
export function ContentHeader({ title, newHref, newLabel, intro }: { title: string; newHref?: string; newLabel?: string; intro: ReactNode }) {
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {newHref && (
          <Link href={newHref} className="btn-primary">
            + {newLabel}
          </Link>
        )}
      </div>
      <p className="mt-2 max-w-3xl text-sm text-slate-500">{intro}</p>
    </>
  );
}

export function BackLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="text-sm text-slate-500 hover:text-slate-900">
      ← {children}
    </Link>
  );
}

export default function ContentList({
  entity,
  basePath,
  items,
  empty,
  thumbClass = "h-12 w-20",
}: {
  entity: "drivers" | "events" | "sponsors" | "packages" | "athletes" | "riders" | "albums" | "ads" | "f1notes" | "f1circuits" | "gossip" | "videos" | "papers" | "series" | "bulletins" | "quizDrivers" | "quizQuestions";
  basePath: string;
  items: ContentListItem[];
  empty: string;
  thumbClass?: string;
}) {
  return (
    <ul className="mt-6 divide-y divide-slate-100 rounded-2xl bg-white ring-1 ring-slate-200">
      {items.length === 0 && <li className="p-10 text-center text-slate-500">{empty}</li>}
      {items.map((item) => (
        <li key={item.id} className="flex flex-wrap items-center gap-4 p-4">
          {item.imageId !== undefined && (
            <div className={`shrink-0 overflow-hidden rounded-lg bg-slate-100 ring-1 ring-slate-200 ${thumbClass}`}>
              {/* eslint-disable-next-line @next/next/no-img-element -- small admin thumbnail */}
              {item.imageId && <img src={`/media/${item.imageId}`} alt="" className="size-full object-cover" />}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <Link href={`${basePath}/${item.id}`} className="font-medium hover:text-brand-700">
              {item.title}
            </Link>
            <div className="text-sm text-slate-500">{item.meta}</div>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {item.badges?.map((b) => (
              <span key={b} className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-medium text-brand-700 ring-1 ring-brand-100">
                {b}
              </span>
            ))}
            <span
              className={`rounded-full px-2.5 py-1 text-xs font-medium ring-1 ${item.active ? "bg-emerald-50 text-emerald-700 ring-emerald-100" : "bg-slate-100 text-slate-600 ring-slate-200"}`}
            >
              {item.active ? "Yayında" : "Gizli"}
            </span>
          </div>
          <div className="flex gap-2">
            <form action={toggleContentAction}>
              <input type="hidden" name="entity" value={entity} />
              <input type="hidden" name="id" value={item.id} />
              <input type="hidden" name="active" value={String(!item.active)} />
              <button type="submit" className="btn-ghost px-3 py-1.5">
                {item.active ? "Gizle" : "Yayınla"}
              </button>
            </form>
            <Link href={`${basePath}/${item.id}`} className="btn-ghost px-3 py-1.5">
              Düzenle
            </Link>
            <form action={deleteContentAction}>
              <input type="hidden" name="entity" value={entity} />
              <input type="hidden" name="id" value={item.id} />
              <ConfirmButton
                message={`"${item.title}" silinsin mi? Bu işlem geri alınamaz.`}
                className="btn border border-red-200 px-3 py-1.5 text-red-600 hover:bg-red-50"
              >
                Sil
              </ConfirmButton>
            </form>
          </div>
        </li>
      ))}
    </ul>
  );
}
