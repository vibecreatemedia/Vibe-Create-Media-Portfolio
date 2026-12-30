import { CheckCircle2, ExternalLink, Globe, Star, X } from 'lucide-react';
import { useEffect } from 'react';
import type { Project } from '../types';

interface ProjectModalProps {
  project: Project | null;
  onClose: () => void;
}

export function ProjectModal({ project, onClose }: ProjectModalProps) {
  useEffect(() => {
    if (!project) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handleKey);
      document.body.style.overflow = '';
    };
  }, [project, onClose]);

  if (!project) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#211C1C]/75 p-4 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-modal-title"
    >
      <div
        className="relative max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-[#E9D9BD] bg-[#FAF8F3] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#E9D9BD] bg-[#FAF8F3]/95 px-6 py-4 backdrop-blur-md">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="rounded-full bg-[#E9D9BD] px-3 py-1 text-xs font-bold text-[#4F1919]">
              {project.category}
            </span>
            {project.isFeatured && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#4F1919] px-2.5 py-1 text-xs font-semibold text-[#D4A62A]">
                <Star className="h-3 w-3 fill-[#D4A62A]" />
                Featured Project
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-[#4F1919]/70 transition hover:bg-[#E9D9BD]/60 hover:text-[#4F1919]"
            aria-label="Close project details"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6 sm:p-8">
          <h2 id="project-modal-title" className="font-display text-2xl font-extrabold text-[#4F1919] sm:text-3xl">
            {project.name}
          </h2>

          {/* Large Preview */}
          <div className="mt-6 overflow-hidden rounded-xl border border-[#E9D9BD] bg-white shadow-md">
            {project.screenshotUrl ? (
              <img
                src={project.screenshotUrl}
                alt={`${project.name} full preview`}
                className="max-h-[440px] w-full object-cover object-top"
              />
            ) : (
              <div className="flex h-64 flex-col items-center justify-center bg-[#4F1919] p-8 text-center text-[#FAF8F3]">
                <Globe className="mb-3 h-10 w-10 text-[#D4A62A]" />
                <p className="font-display text-lg font-bold">{project.name}</p>
              </div>
            )}
          </div>

          {/* Description */}
          <div className="mt-7">
            <h3 className="text-xs font-bold tracking-wider text-[#4F1919]/70 uppercase">
              Project Overview
            </h3>
            <p className="mt-2.5 whitespace-pre-line text-base leading-relaxed text-[#211C1C]">
              {project.description}
            </p>
          </div>

          {/* Main Features & Technologies */}
          <div className="mt-7 grid grid-cols-1 gap-6 md:grid-cols-2">
            {project.features.length > 0 && (
              <div className="rounded-xl border border-[#E9D9BD] bg-white p-5">
                <h3 className="text-xs font-bold tracking-wider text-[#4F1919] uppercase">
                  Main Features
                </h3>
                <ul className="mt-3 space-y-2.5">
                  {project.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2.5 text-sm text-[#211C1C]">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#4F1919]" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {project.technologies.length > 0 && (
              <div className="rounded-xl border border-[#E9D9BD] bg-white p-5">
                <h3 className="text-xs font-bold tracking-wider text-[#4F1919] uppercase">
                  Technologies Used
                </h3>
                <div className="mt-3 flex flex-wrap gap-2">
                  {project.technologies.map((tech) => (
                    <span
                      key={tech}
                      className="rounded-lg border border-[#E9D9BD] bg-[#FAF8F3] px-3 py-1.5 text-xs font-semibold text-[#4F1919]"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Live Website URL & Visit Button */}
          <div className="mt-8 flex flex-col items-start justify-between gap-4 rounded-xl border border-[#E9D9BD] bg-[#E9D9BD]/50 p-5 sm:flex-row sm:items-center">
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold tracking-wider text-[#4F1919] uppercase">
                Live Website URL
              </p>
              <a
                href={project.url}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1 block truncate font-mono text-sm font-medium text-[#211C1C] underline decoration-[#4F1919]/40 underline-offset-2 hover:text-[#4F1919]"
              >
                {project.url}
              </a>
            </div>
            <a
              href={project.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#4F1919] px-6 py-3 text-sm font-bold text-[#FAF8F3] shadow-sm transition hover:bg-[#3B1212]"
            >
              Visit Website
              <ExternalLink className="h-4 w-4" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
