import { iconPath } from "@/lib/icons";
import type { PublicService as Service } from "@/lib/services";

export default function ServiceCard({ service, detailed = false }: { service: Service; detailed?: boolean }) {
  return (
    <article id={service.slug} className="group scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-6 transition hover:-translate-y-0.5 hover:border-brand-400 hover:shadow-lg hover:shadow-brand-100">
      <div className="grid size-11 place-items-center rounded-xl bg-brand-50 text-brand-600">
        <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d={iconPath(service.icon)} />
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
