import { FolderKanban, Globe, Layers } from 'lucide-react';
import type { PortfolioStats } from '../types';

interface StatsSectionProps {
  stats: PortfolioStats | null;
}

export function StatsSection({ stats }: StatsSectionProps) {
  const items = [
    {
      label: 'Total Websites Developed',
      value: stats?.totalWebsitesDeveloped ?? 0,
      icon: Globe,
    },
    {
      label: 'Active Portfolio Projects',
      value: stats?.totalProjects ?? 0,
      icon: FolderKanban,
    },
    {
      label: 'Business Categories',
      value: stats?.categoriesOfProjects ?? 0,
      icon: Layers,
    },
  ];

  return (
    <section className="relative z-10 mx-auto -mt-8 max-w-6xl px-4 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 sm:gap-6">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.label}
              className="flex items-center gap-4 rounded-2xl border border-[#E9D9BD] bg-[#FAF8F3] p-6 shadow-md transition-all duration-300 hover:-translate-y-1 hover:border-[#4F1919]/30 hover:shadow-lg"
            >
              <div className="flex h-13 w-13 shrink-0 items-center justify-center rounded-xl bg-[#4F1919] text-[#D4A62A] shadow-sm">
                <Icon className="h-6 w-6" />
              </div>
              <div>
                <p className="font-display text-3xl font-extrabold tracking-tight text-[#4F1919]">
                  {item.value}
                </p>
                <p className="mt-0.5 text-sm font-medium text-[#211C1C]/75">{item.label}</p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
