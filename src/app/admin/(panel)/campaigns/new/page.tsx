import type { Metadata } from "next";
import { BackLink } from "@/components/admin/ContentList";
import { CampaignForm } from "@/components/admin/CampaignForms";
import { requireAdmin } from "@/lib/auth";
import { bulletinsRepo } from "@/lib/bulletins";
import { AUDIENCE_INFO, AUDIENCES, audienceSizes } from "@/lib/campaigns";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "Yeni e-posta" };

/** ?bulletin=ID starts from a members' bulletin issue: its summary and a link to read it. */
export default async function NewCampaignPage({ searchParams }: PageProps<"/admin/campaigns/new">) {
  await requireAdmin("admin");
  const [sizes, sp] = await Promise.all([audienceSizes(), searchParams]);
  const b = sp.bulletin ? await bulletinsRepo.get(Number(sp.bulletin)) : null;
  const url = site.url.replace(/\/$/, "");
  const initial = b
    ? {
        audience: "race_alerts",
        subject_tr: `Üye bülteni: ${b.title_tr}`,
        subject_en: b.title_en ? `Members' bulletin: ${b.title_en}` : "",
        body_tr: `${b.summary_tr || b.title_tr}\n\n[Sayının tamamını oku](${url}/tr/account/bulletin/${b.slug})`,
        body_en: b.title_en ? `${b.summary_en || b.title_en}\n\n[Read the full issue](${url}/en/account/bulletin/${b.slug})` : "",
      }
    : { audience: "newsletter", subject_tr: "", subject_en: "", body_tr: "", body_en: "" };
  return (
    <>
      <BackLink href="/admin/campaigns">E-posta gönder</BackLink>
      <h1 className="mt-4 mb-6 text-2xl font-semibold tracking-tight">Yeni e-posta</h1>
      <CampaignForm initial={initial} audiences={AUDIENCES.map((a) => ({ value: a, ...AUDIENCE_INFO[a], size: sizes[a] }))} />
    </>
  );
}
