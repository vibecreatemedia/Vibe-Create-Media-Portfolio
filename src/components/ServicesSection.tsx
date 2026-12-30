import {
  Code2,
  Globe,
  Palette,
  Search,
  Share2,
  ShoppingBag,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import type { ServiceItem } from '../types';

interface ServicesSectionProps {
  services: ServiceItem[];
}

const ICON_MAP = {
  Code2,
  ShoppingBag,
  TrendingUp,
  Share2,
  Search,
  Palette,
  Sparkles,
  Globe,
} as const;

export function ServicesSection({ services }: ServicesSectionProps) {
  if (services.length === 0) return null;

  return (
    <section id="services" className="border-t border-[#E9D9BD] bg-[#E9D9BD]/45 py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <span className="inline-flex items-center rounded-full border border-[#4F1919]/20 bg-[#FAF8F3] px-3.5 py-1 text-xs font-bold tracking-wider text-[#4F1919] uppercase">
            Our Services
          </span>
          <h2 className="font-display mt-4 text-3xl font-extrabold tracking-tight text-[#4F1919] sm:text-4xl">
            Digital Solutions Built for Measurable Growth
          </h2>
          <p className="mt-3 text-base leading-relaxed text-[#211C1C]/80">
            End-to-end website engineering, branding, and performance marketing tailored to help
            modern businesses stand out and convert.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {services.map((service) => {
            const Icon =
              ICON_MAP[service.icon as keyof typeof ICON_MAP] || Globe;
            return (
              <div
                key={service.id}
                className="group flex flex-col rounded-2xl border border-[#E9D9BD] bg-[#FAF8F3] p-7 shadow-xs transition-all duration-300 hover:-translate-y-1 hover:border-[#4F1919]/40 hover:shadow-lg"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#4F1919] text-[#D4A62A] transition-colors group-hover:bg-[#D4A62A] group-hover:text-[#211C1C]">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="font-display mt-5 text-xl font-bold text-[#4F1919]">
                  {service.title}
                </h3>
                <p className="mt-2.5 flex-1 text-sm leading-relaxed text-[#211C1C]/80">
                  {service.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
