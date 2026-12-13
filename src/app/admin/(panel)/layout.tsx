import Link from "next/link";
import { Suspense } from "react";
import { getAdmin, ROLE_LABELS, type Role } from "@/lib/auth";
import { MOTO_ENABLED } from "@/lib/features";
import { logoutAction } from "../actions";

/** `roles` omitted: every signed-in user. Pages and actions check the role again on the server. */
const LINKS: { href: string; label: string; roles?: Role[] }[] = [
  { href: "/admin", label: "Özet" },
  { href: "/admin/requests", label: "Talepler", roles: ["admin"] },
  { href: "/admin/registrations", label: "Kayıtlar", roles: ["admin"] },
  { href: "/admin/events", label: "Takvim & sonuçlar" },
  { href: "/admin/team", label: "Takım" },
  ...(MOTO_ENABLED ? [{ href: "/admin/riders", label: "Sporcular" }] : []),
  { href: "/admin/f1-drivers", label: "F1 pilotları" },
  { href: "/admin/f1-circuits", label: "F1 pistleri" },
  { href: "/admin/videos", label: "Videolar" },
  { href: "/admin/gossip", label: "Dedikodu köşesi" },
  { href: "/admin/papers", label: "Haftalık gazete" },
  { href: "/admin/athletes", label: "Takip edilen sporcular" },
  { href: "/admin/series", label: "Seriler" },
  { href: "/admin/quiz", label: "F1 testi" },
  { href: "/admin/news", label: "Haberler" },
  { href: "/admin/services", label: "Programlar" },
  { href: "/admin/sponsors", label: "Sponsorlar" },
  { href: "/admin/gallery", label: "Galeri" },
  { href: "/admin/ads", label: "Reklamlar", roles: ["admin"] },
  { href: "/admin/stats", label: "İstatistikler" },
  { href: "/admin/newsletter", label: "Bülten", roles: ["admin"] },
  { href: "/admin/members", label: "Üyeler", roles: ["admin"] },
  { href: "/admin/bulletins", label: "Üye bülteni" },
  { href: "/admin/settings", label: "Ayarlar", roles: ["admin"] },
  { href: "/admin/legal", label: "Yasal metinler", roles: ["admin"] },
  { href: "/admin/users", label: "Kullanıcılar", roles: ["admin"] },
];

const item = "rounded-lg px-3 py-2 whitespace-nowrap hover:bg-slate-100";

async function Nav() {
  const me = await getAdmin();
  if (!me) return null;
  return (
    <>
      {LINKS.filter((l) => !l.roles || l.roles.includes(me.role)).map((l) => (
        <Link key={l.href} href={l.href} className={item}>
          {l.label}
        </Link>
      ))}
      <a href="/tr" target="_blank" className={`${item} text-slate-500`}>
        Siteyi aç ↗
      </a>
      <Link href="/admin/account" className={`${item} text-slate-500 md:mt-4`}>
        Hesabım
        <span className="block text-xs text-slate-400">
          {me.username} · {ROLE_LABELS[me.role]}
          {!me.twoFactor && <span className="text-amber-600"> · 2FA kapalı</span>}
        </span>
      </Link>
    </>
  );
}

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
          <Suspense fallback={<div className="h-96" aria-hidden />}>
            <Nav />
          </Suspense>
          <form action={logoutAction}>
            <button type="submit" className="w-full rounded-lg px-3 py-2 text-left whitespace-nowrap text-slate-500 hover:bg-slate-100">
              Çıkış yap
            </button>
          </form>
        </nav>
      </aside>
      <main className="flex-1 p-5 md:p-10">{children}</main>
    </div>
  );
}
