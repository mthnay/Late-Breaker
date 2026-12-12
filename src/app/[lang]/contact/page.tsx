import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { site } from "@/lib/site";
import PageHeader from "@/components/PageHeader";
import ContactForm from "@/components/ContactForm";

export async function generateMetadata({ params }: PageProps<"/[lang]/contact">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const dict = await getDictionary(lang);
  return { title: dict.contact.title, description: dict.contact.subtitle };
}

export default async function ContactPage({ params }: PageProps<"/[lang]/contact">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  const services = dict.services.items.map(({ slug, title }) => ({ slug, title }));

  return (
    <>
      <PageHeader title={dict.contact.title} subtitle={dict.contact.subtitle} />
      <section className="container-page grid gap-12 py-16 lg:grid-cols-[2fr_1fr]">
        <ContactForm lang={lang} t={dict.contact} services={services} otherLabel={lang === "tr" ? "Diğer" : "Other"} />
        <aside className="h-fit space-y-6 rounded-2xl bg-slate-50 p-6 text-sm ring-1 ring-slate-200">
          <h2 className="text-base font-semibold">{dict.contact.infoTitle}</h2>
          <div>
            <p className="text-slate-500">{dict.contact.emailLabel}</p>
            <a href={`mailto:${site.email}`} className="font-medium text-brand-600 hover:text-brand-700">
              {site.email}
            </a>
          </div>
          <div>
            <p className="text-slate-500">{dict.contact.hoursLabel}</p>
            <p className="font-medium">{dict.contact.hours}</p>
          </div>
        </aside>
      </section>
    </>
  );
}
