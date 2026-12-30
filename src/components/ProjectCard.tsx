import { ExternalLink, Globe, Star } from 'lucide-react';
import type { Project } from '../types';

interface ProjectCardProps {
  project: Project;
  onSelect: (project: Project) => void;
}

export function ProjectCard({ project, onSelect }: ProjectCardProps) {
  return (
    <article
      onClick={() => onSelect(project)}
      className="group flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-[#E9D9BD] bg-white shadow-sm transition-all duration-300 hover:-translate-y-1.5 hover:border-[#4F1919]/40 hover:shadow-xl"
    >
      {/* Clean website preview (no URL pill shown) */}
      <div className="relative overflow-hidden border-b border-[#E9D9BD] bg-[#FAF8F3]">
        <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#E9D9BD]/30">
          {project.screenshotUrl ? (
            <img
              src={project.screenshotUrl}
              alt={`${project.name} website preview`}
              loading="lazy"
              className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center bg-[#4F1919] p-6 text-center text-[#FAF8F3]">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-[#D4A62A]/40 bg-[#3B1212]">
                <Globe className="h-6 w-6 text-[#D4A62A]" />
              </div>
              <p className="font-display text-base font-bold text-[#FAF8F3]">{project.name}</p>
            </div>
          )}

          {project.isFeatured && (
            <span className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-full bg-[#4F1919] px-2.5 py-1 text-[11px] font-semibold text-[#D4A62A] shadow-sm">
              <Star className="h-3 w-3 fill-[#D4A62A]" />
              Featured
            </span>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <span className="inline-flex items-center rounded-full bg-[#E9D9BD]/70 px-3 py-1 text-xs font-bold text-[#4F1919]">
            {project.category}
          </span>
          <span className="text-xs font-semibold text-[#4F1919]/70 transition-colors group-hover:text-[#4F1919]">
            Details &rarr;
          </span>
        </div>

        <h3 className="font-display text-lg font-bold text-[#211C1C] transition-colors group-hover:text-[#4F1919]">
          {project.name}
        </h3>

        <p className="mt-2 line-clamp-2 flex-1 text-sm leading-relaxed text-[#211C1C]/75">
          {project.description}
        </p>

        {project.technologies.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {project.technologies.slice(0, 4).map((tech) => (
              <span
                key={tech}
                className="rounded-md border border-[#E9D9BD] bg-[#FAF8F3] px-2 py-0.5 text-[11px] font-medium text-[#4F1919]"
              >
                {tech}
              </span>
            ))}
            {project.technologies.length > 4 && (
              <span className="rounded-md border border-[#E9D9BD] bg-[#FAF8F3] px-2 py-0.5 text-[11px] font-medium text-[#211C1C]/60">
                +{project.technologies.length - 4}
              </span>
            )}
          </div>
        )}

        <div className="mt-5 flex items-center gap-2.5 border-t border-[#E9D9BD]/70 pt-4">
          <a
            href={project.url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#4F1919] px-4 py-2.5 text-xs font-bold text-[#FAF8F3] transition hover:bg-[#3B1212] sm:text-sm"
          >
            View Live Website
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
          <a
            href={project.url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="inline-flex items-center justify-center rounded-xl border border-[#4F1919]/25 bg-[#FAF8F3] px-3.5 py-2.5 text-xs font-bold text-[#4F1919] transition hover:border-[#4F1919] hover:bg-[#E9D9BD]/60 sm:text-sm"
          >
            Open Website
          </a>
        </div>
      </div>
    </article>
  );
}
