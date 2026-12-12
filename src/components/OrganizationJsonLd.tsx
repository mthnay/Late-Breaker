import { getSettings } from "@/lib/settings";
import { SOCIAL_KEYS } from "@/lib/settings-schema";
import { site } from "@/lib/site";

/** schema.org Organization data for search engines, built from site settings. Render inside <Suspense>. */
export default async function OrganizationJsonLd({ description }: { description: string }) {
  const s = await getSettings();
  const data = {
    "@context": "https://schema.org",
    "@type": "SportsOrganization",
    name: site.name,
    ...(s.legal_name ? { legalName: s.legal_name } : {}),
    url: site.url,
    description,
    ...(s.contact_email ? { email: s.contact_email } : {}),
    ...(s.phone ? { telephone: s.phone } : {}),
    ...(s.address ? { address: s.address.replace(/\s*\n\s*/g, ", ") } : {}),
    sameAs: SOCIAL_KEYS.map((k) => s[k]).filter(Boolean),
  };
  // Escape "<" so admin-entered text can never close the script tag.
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
