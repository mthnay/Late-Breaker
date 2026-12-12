import Link from "next/link";
import { logoutAction } from "../actions";

export default function PanelLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <aside className="border-b border-slate-200 bg-white md:w-60 md:border-r md:border-b-0">
        <div className="flex items-center gap-2 px-5 py-5 font-semibold">
          <span aria-hidden className="grid size-8 place-items-center rounded-lg bg-brand-600 text-sm font-bold text-white">
            LB
          </span>
          Yönetim
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-3 text-sm md:flex-col">
          <Link href="/admin" className="rounded-lg px-3 py-2 whitespace-nowrap hover:bg-slate-100">
            Talepler
          </Link>
          <Link href="/admin/registrations" className="rounded-lg px-3 py-2 whitespace-nowrap hover:bg-slate-100">
            Kayıtlar
          </Link>
          <Link href="/admin/events" className="rounded-lg px-3 py-2 whitespace-nowrap hover:bg-slate-100">
            Takvim & sonuçlar
          </Link>
          <Link href="/admin/team" className="rounded-lg px-3 py-2 whitespace-nowrap hover:bg-slate-100">
            Takım
          </Link>
          <Link href="/admin/athletes" className="rounded-lg px-3 py-2 whitespace-nowrap hover:bg-slate-100">
            Takip edilen sporcular
          </Link>
          <Link href="/admin/news" className="rounded-lg px-3 py-2 whitespace-nowrap hover:bg-slate-100">
            Haberler
          </Link>
          <Link href="/admin/services" className="rounded-lg px-3 py-2 whitespace-nowrap hover:bg-slate-100">
            Programlar
          </Link>
          <Link href="/admin/sponsors" className="rounded-lg px-3 py-2 whitespace-nowrap hover:bg-slate-100">
            Sponsorlar
          </Link>
          <Link href="/admin/gallery" className="rounded-lg px-3 py-2 whitespace-nowrap hover:bg-slate-100">
            Galeri
          </Link>
          <Link href="/admin/stats" className="rounded-lg px-3 py-2 whitespace-nowrap hover:bg-slate-100">
            İstatistikler
          </Link>
          <Link href="/admin/newsletter" className="rounded-lg px-3 py-2 whitespace-nowrap hover:bg-slate-100">
            Bülten
          </Link>
          <Link href="/admin/settings" className="rounded-lg px-3 py-2 whitespace-nowrap hover:bg-slate-100">
            Ayarlar
          </Link>
          <a href="/tr" target="_blank" className="rounded-lg px-3 py-2 text-slate-500 hover:bg-slate-100">
            Siteyi aç ↗
          </a>
          <form action={logoutAction} className="md:mt-4">
            <button type="submit" className="w-full rounded-lg px-3 py-2 text-left text-slate-500 hover:bg-slate-100">
              Çıkış yap
            </button>
          </form>
        </nav>
      </aside>
      <main className="flex-1 p-5 md:p-10">{children}</main>
    </div>
  );
}
