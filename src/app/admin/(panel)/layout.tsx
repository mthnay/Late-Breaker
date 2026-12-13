import Link from "next/link";
import { Suspense } from "react";
import { getAdmin, ROLE_LABELS, type Role } from "@/lib/auth";
import { MOTO_ENABLED } from "@/lib/features";
import AdminNav from "@/components/admin/AdminNav";
import QuickSearch from "@/components/admin/QuickSearch";
import { logoutAction } from "../actions";

type NavLink = { href: string; label: string; roles?: Role[] };

/** `roles` omitted: every signed-in user. Pages and actions check the role again on the server. */
const GROUPS: { title: string | null; links: NavLink[] }[] = [
  {
    title: null,
    links: [
      { href: "/admin", label: "Özet" },
      { href: "/admin/search", label: "Ara" },
    ],
  },
  {
    title: "Haber & içerik",
    links: [
      { href: "/admin/news", label: "Haberler" },
      { href: "/admin/papers", label: "Haftalık gazete" },
      { href: "/admin/gossip", label: "Dedikodu köşesi" },
      { href: "/admin/videos", label: "Videolar" },
      { href: "/admin/gallery", label: "Galeri" },
    ],
  },
  {
    title: "F1 & yarış",
    links: [
      { href: "/admin/events", label: "Takvim & sonuçlar" },
      { href: "/admin/f1-drivers", label: "F1 pilotları" },
      { href: "/admin/f1-circuits", label: "F1 pistleri" },
      { href: "/admin/quiz", label: "F1 testi" },
      { href: "/admin/series", label: "Seriler" },
      { href: "/admin/athletes", label: "Takip edilen sporcular" },
      ...(MOTO_ENABLED ? [{ href: "/admin/riders", label: "Sporcular" }] : []),
    ],
  },
  {
    title: "Üyeler & e-posta",
    links: [
      { href: "/admin/members", label: "Üyeler", roles: ["admin"] },
      { href: "/admin/bulletins", label: "Üye bülteni" },
      { href: "/admin/newsletter", label: "Bülten aboneleri", roles: ["admin"] },
      { href: "/admin/campaigns", label: "E-posta gönder", roles: ["admin"] },
    ],
  },
  {
    title: "Takım & iş",
    links: [
      { href: "/admin/requests", label: "Talepler", roles: ["admin"] },
      { href: "/admin/registrations", label: "Kayıtlar", roles: ["admin"] },
      { href: "/admin/team", label: "Takım" },
      { href: "/admin/services", label: "Programlar" },
      { href: "/admin/sponsors", label: "Sponsorlar" },
      { href: "/admin/ads", label: "Reklamlar", roles: ["admin"] },
    ],
  },
  {
    title: "Site",
    links: [
      { href: "/admin/stats", label: "İstatistikler" },
      { href: "/admin/activity", label: "İşlem geçmişi", roles: ["admin"] },
      { href: "/admin/settings", label: "Ayarlar", roles: ["admin"] },
      { href: "/admin/legal", label: "Yasal metinler", roles: ["admin"] },
      { href: "/admin/users", label: "Kullanıcılar", roles: ["admin"] },
    ],
  },
];

const item = "block rounded-lg px-3 py-1.5 whitespace-nowrap hover:bg-slate-100";

async function Nav() {
  const me = await getAdmin();
  if (!me) return null;
  const groups = GROUPS.map((g) => ({ title: g.title, links: g.links.filter((l) => !l.roles || l.roles.includes(me.role)).map(({ href, label }) => ({ href, label })) })).filter(
    (g) => g.links.length > 0,
  );
  return (
    <AdminNav
      groups={groups}
      footer={
        <>
          <a href="/tr" target="_blank" className={`${item} text-slate-500`}>
            Siteyi aç ↗
          </a>
          <Link href="/admin/account" className={`${item} text-slate-500`}>
            Hesabım
            <span className="block text-xs text-slate-400">
              {me.username} · {ROLE_LABELS[me.role]}
              {!me.twoFactor && <span className="text-amber-600"> · 2FA kapalı</span>}
            </span>
          </Link>
          <form action={logoutAction}>
            <button type="submit" className={`${item} w-full text-left text-slate-500`}>
              Çıkış yap
            </button>
          </form>
        </>
      }
    />
  );
}

export default function PanelLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <aside className="border-b border-slate-200 bg-white md:sticky md:top-0 md:h-screen md:w-60 md:shrink-0 md:overflow-y-auto md:border-r md:border-b-0">
        <div className="flex items-center gap-2 px-5 py-5 font-semibold">
          <span aria-hidden className="grid size-8 place-items-center rounded-lg bg-brand-600 text-sm font-bold text-white">
            LB
          </span>
          Yönetim
        </div>
        <Suspense fallback={<div className="h-12 md:h-96" aria-hidden />}>
          <Nav />
        </Suspense>
      </aside>
      <main className="flex-1 p-5 md:p-10">{children}</main>
      <QuickSearch />
    </div>
  );
}
