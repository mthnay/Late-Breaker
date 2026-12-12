import Image from "next/image";
import Link from "next/link";
import type { Locale } from "@/i18n/config";
import { mediaUrl } from "@/lib/media";
import type { PublicProject } from "@/lib/projects";

export default function ProjectCard({ project, lang }: { project: PublicProject; lang: Locale }) {
  const img = mediaUrl(project.image_id);
  return (
    <article className="group overflow-hidden rounded-2xl border border-slate-200 bg-white transition hover:-translate-y-0.5 hover:border-brand-400 hover:shadow-lg hover:shadow-brand-100">
      <Link href={`/${lang}/projects/${project.slug}`} className="block">
        <div className="relative aspect-[16/10] bg-gradient-to-br from-brand-50 to-slate-100">
          {img ? (
            <Image
              src={img}
              alt={project.title}
              fill
              unoptimized
              sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
              className="object-cover transition duration-500 group-hover:scale-[1.03]"
            />
          ) : (
            <span aria-hidden className="absolute inset-0 grid place-items-center text-5xl font-semibold text-brand-400/40">
              {project.title.slice(0, 1)}
            </span>
          )}
        </div>
        <div className="p-6">
          <p className="text-xs font-medium tracking-wide text-slate-500 uppercase">
            {[project.client, project.year].filter(Boolean).join(" · ")}
          </p>
          <h3 className="mt-2 text-lg font-semibold group-hover:text-brand-700">{project.title}</h3>
          <p className="mt-2 text-sm leading-6 text-slate-600">{project.summary}</p>
          {project.tags.length > 0 && (
            <ul className="mt-4 flex flex-wrap gap-1.5">
              {project.tags.map((t) => (
                <li key={t} className="rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-600">
                  {t}
                </li>
              ))}
            </ul>
          )}
        </div>
      </Link>
    </article>
  );
}
