import type { Metadata } from "next";
import Link from "next/link";
import { adminSearch } from "@/lib/admin-search";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Ara" };

export default async function AdminSearchPage({ searchParams }: PageProps<"/admin/search">) {
  const me = await requireAdmin();
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q : "";
  const groups = await adminSearch(q, me.role);
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Panelde ara</h1>
      <form className="mt-4 flex max-w-2xl gap-2" role="search">
        <input
          name="q"
          type="search"
          defaultValue={q}
          autoFocus
          placeholder="Haber, etkinlik, pilot, üye e-postası, kayıt kodu…"
          aria-label="Aranacak metin"
          className="field mt-0 flex-1"
        />
        <button type="submit" className="btn-primary">
          Ara
        </button>
      </form>
      <p className="mt-2 text-xs text-slate-500">İpucu: panelin her yerinde Ctrl+K (Mac&apos;te ⌘K) ile aramayı açabilirsiniz.</p>
      {q.trim().length >= 2 && groups.length === 0 && <p className="mt-8 text-slate-500">&quot;{q}&quot; için sonuç yok.</p>}
      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        {groups.map((g) => (
          <section key={g.title} className="rounded-2xl bg-white p-5 ring-1 ring-slate-200">
            <h2 className="text-sm font-semibold text-slate-500">{g.title}</h2>
            <ul className="mt-2 divide-y divide-slate-100">
              {g.hits.map((h, i) => (
                <li key={`${h.href}-${i}`}>
                  <Link href={h.href} className="flex items-baseline justify-between gap-4 py-2.5 text-sm hover:text-brand-700">
                    <span className="min-w-0 truncate font-medium">{h.title}</span>
                    <span className="shrink-0 text-xs text-slate-400">{h.meta}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}
