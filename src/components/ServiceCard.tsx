import type { Dictionary } from "@/i18n/get-dictionary";

type Service = Dictionary["services"]["items"][number];

const icons: Record<string, string> = {
  "web-development": "M4 5h16v11H4zM8 20h8M12 16v4",
  "e-commerce": "M3 4h2l2.4 11h10.2L20 8H6.2M9 20a1 1 0 1 0 0-.01M17 20a1 1 0 1 0 0-.01",
  "api-development": "M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16",
  "cloud-hosting": "M7 18h10a4 4 0 0 0 .5-7.97A6 6 0 0 0 6 9.5 4.25 4.25 0 0 0 7 18z",
  "seo-performance": "M4 19V5M4 19h16M8 15l4-4 3 3 5-6",
  maintenance: "M14.7 6.3a4 4 0 0 0-5.4 5.4L4 17v3h3l5.3-5.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z",
};

export default function ServiceCard({ service, detailed = false }: { service: Service; detailed?: boolean }) {
  return (
    <article id={service.slug} className="group scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-6 transition hover:-translate-y-0.5 hover:border-brand-400 hover:shadow-lg hover:shadow-brand-100">
      <div className="grid size-11 place-items-center rounded-xl bg-brand-50 text-brand-600">
        <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d={icons[service.slug]} />
        </svg>
      </div>
      <h3 className="mt-5 text-lg font-semibold">{service.title}</h3>
      <p className="mt-2 text-sm leading-6 text-slate-600">{service.summary}</p>
      {detailed && (
        <ul className="mt-5 space-y-2 text-sm text-slate-700">
          {service.features.map((f) => (
            <li key={f} className="flex items-start gap-2">
              <span aria-hidden className="mt-1.5 size-1.5 shrink-0 rounded-full bg-brand-500" />
              {f}
            </li>
          ))}
        </ul>
      )}
    </article>
  );
}
