import { FolderOpen, Search, ShieldCheck, Star, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { AboutSection } from '../components/AboutSection';
import { ContactSection } from '../components/ContactSection';
import { Footer } from '../components/Footer';
import { Hero } from '../components/Hero';
import { Navbar } from '../components/Navbar';
import { ProjectCard } from '../components/ProjectCard';
import { ProjectModal } from '../components/ProjectModal';
import { ServicesSection } from '../components/ServicesSection';
import { StatsSection } from '../components/StatsSection';
import { fetchProjects, fetchSiteData, fetchStats } from '../lib/api';
import {
  PROJECT_CATEGORIES,
  type PortfolioStats,
  type Project,
  type ServiceItem,
  type SiteSettings,
} from '../types';

interface PortfolioPageProps {
  onNavigateAdmin: () => void;
}

const FALLBACK_SETTINGS: SiteSettings = {
  hero_heading: 'We Build Digital Experiences That Grow Businesses.',
  hero_subheading:
    'Vibe Create Media is a website development and digital marketing agency crafting high-converting websites, e-commerce platforms, and measurable growth systems.',
  about_heading: 'About Vibe Create Media',
  about_subheading:
    'A revenue-first growth, branding, and web development partner built to replace generic agency playbooks with measurable systems.',
  about_body:
    'At Vibe Create Media, we treat growth as an engineered system rather than a collection of disconnected campaigns.',
  contact_company: 'Vibe Create Media',
  contact_phone: '+91 98765 43210',
  contact_email: 'contact@vibecreatemedia.com',
  contact_whatsapp: 'https://wa.me/919876543210',
  contact_address: 'Latur, Maharashtra, India',
  social_linkedin: 'https://linkedin.com',
  social_instagram: 'https://instagram.com',
  social_twitter: 'https://x.com',
  social_facebook: 'https://facebook.com',
};

export function PortfolioPage({ onNavigateAdmin }: PortfolioPageProps) {
  const [projects, setProjects] = useState<Project[]>([]);
  const [stats, setStats] = useState<PortfolioStats | null>(null);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [settings, setSettings] = useState<SiteSettings>(FALLBACK_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [activeProject, setActiveProject] = useState<Project | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        setLoading(true);
        const [projRes, statsRes, siteRes] = await Promise.all([
          fetchProjects(),
          fetchStats(),
          fetchSiteData(),
        ]);
        if (!active) return;
        setProjects(projRes.projects);
        setStats(statsRes);
        setServices(siteRes.services);
        setSettings(siteRes.settings);
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Failed to load portfolio projects.');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const featuredProjects = useMemo(
    () => projects.filter((p) => p.isFeatured),
    [projects]
  );

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return projects.filter((project) => {
      const matchesCategory =
        selectedCategory === 'All' || project.category === selectedCategory;
      if (!matchesCategory) return false;
      if (!q) return true;
      return (
        project.name.toLowerCase().includes(q) ||
        project.description.toLowerCase().includes(q) ||
        project.category.toLowerCase().includes(q) ||
        project.technologies.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [projects, searchQuery, selectedCategory]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { All: projects.length };
    for (const cat of PROJECT_CATEGORIES) {
      counts[cat] = 0;
    }
    for (const p of projects) {
      counts[p.category] = (counts[p.category] || 0) + 1;
    }
    return counts;
  }, [projects]);

  return (
    <div className="min-h-screen bg-[#FAF8F3] text-[#211C1C]">
      <Navbar onNavigateAdmin={onNavigateAdmin} />

      <main>
        <Hero
          heading={settings.hero_heading}
          subheading={settings.hero_subheading}
          totalProjects={stats?.totalProjects ?? projects.length}
        />
        <StatsSection stats={stats} />

        <AboutSection
          heading={settings.about_heading}
          subheading={settings.about_subheading}
          body={settings.about_body}
        />

        <ServicesSection services={services} />

        {/* Featured Projects Section */}
        {featuredProjects.length > 0 && (
          <section id="featured" className="mx-auto max-w-7xl px-4 pt-20 sm:px-6 lg:px-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#4F1919] px-3 py-1 text-xs font-bold tracking-wide text-[#D4A62A] uppercase">
                  <Star className="h-3.5 w-3.5 fill-[#D4A62A]" />
                  Highlighted Work
                </span>
                <h2 className="font-display mt-3 text-3xl font-extrabold tracking-tight text-[#4F1919]">
                  Featured Websites
                </h2>
              </div>
              <p className="max-w-md text-sm text-[#211C1C]/75">
                Selected flagship websites crafted by Vibe Create Media.
              </p>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {featuredProjects.map((project) => (
                <ProjectCard
                  key={`featured-${project.id}`}
                  project={project}
                  onSelect={setActiveProject}
                />
              ))}
            </div>
          </section>
        )}

        {/* Our Website Portfolio Section */}
        <section id="projects" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div>
              <span className="inline-flex items-center rounded-full border border-[#4F1919]/20 bg-[#E9D9BD]/60 px-3.5 py-1 text-xs font-bold tracking-wide text-[#4F1919] uppercase">
                Our Website Portfolio
              </span>
              <h2 className="font-display mt-3 text-3xl font-extrabold tracking-tight text-[#4F1919] sm:text-4xl">
                Our Projects
              </h2>
              <p className="mt-2 max-w-2xl text-base text-[#211C1C]/80">
                Explore completed websites developed by Vibe Create Media. Click any card for
                details or visit the live website directly.
              </p>
            </div>

            {/* Search Input */}
            <div className="relative w-full lg:w-80">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#4F1919]/60" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search websites by name or tech..."
                aria-label="Search projects by name"
                className="w-full rounded-xl border border-[#E9D9BD] bg-white py-2.5 pr-9 pl-10 text-sm text-[#211C1C] shadow-xs outline-none transition focus:border-[#4F1919]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-[#211C1C]/50 hover:text-[#4F1919]"
                  aria-label="Clear search"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Category Filter Pills */}
          <div className="mt-8 flex flex-wrap gap-2" role="tablist" aria-label="Project categories">
            {['All', ...PROJECT_CATEGORIES].map((category) => {
              const active = selectedCategory === category;
              const count = categoryCounts[category] ?? 0;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => setSelectedCategory(category)}
                  className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-all sm:text-sm ${
                    active
                      ? 'bg-[#4F1919] text-[#FAF8F3] shadow-sm'
                      : 'border border-[#E9D9BD] bg-white text-[#211C1C] hover:border-[#4F1919]/40 hover:text-[#4F1919]'
                  }`}
                >
                  <span>{category === 'All' ? 'All Projects' : category}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] ${
                      active ? 'bg-[#D4A62A] text-[#211C1C]' : 'bg-[#E9D9BD]/70 text-[#4F1919]'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Projects Grid / States */}
          {loading ? (
            <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-96 animate-pulse rounded-2xl border border-[#E9D9BD] bg-white p-5"
                >
                  <div className="h-44 rounded-xl bg-[#E9D9BD]/40" />
                  <div className="mt-5 h-5 w-2/3 rounded bg-[#E9D9BD]/40" />
                  <div className="mt-3 h-4 w-full rounded bg-[#E9D9BD]/40" />
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="mt-10 rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center">
              <p className="text-sm font-semibold text-rose-800">{error}</p>
            </div>
          ) : filteredProjects.length === 0 ? (
            <div className="mt-10 rounded-2xl border border-dashed border-[#4F1919]/30 bg-white p-12 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E9D9BD]/60 text-[#4F1919]">
                <FolderOpen className="h-7 w-7" />
              </div>
              {projects.length === 0 ? (
                <>
                  <h3 className="font-display mt-4 text-xl font-bold text-[#4F1919]">
                    No Active Projects Published Yet
                  </h3>
                  <p className="mx-auto mt-2 max-w-md text-sm text-[#211C1C]/75">
                    Add or activate your completed websites through the Admin Dashboard and they
                    will appear here automatically.
                  </p>
                  <button
                    type="button"
                    onClick={onNavigateAdmin}
                    className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#4F1919] px-5 py-2.5 text-sm font-bold text-[#FAF8F3] shadow-sm transition hover:bg-[#3B1212]"
                  >
                    <ShieldCheck className="h-4 w-4 text-[#D4A62A]" />
                    Open Admin Dashboard
                  </button>
                </>
              ) : (
                <>
                  <h3 className="font-display mt-4 text-lg font-bold text-[#4F1919]">
                    No matching websites found
                  </h3>
                  <p className="mt-1.5 text-sm text-[#211C1C]/75">
                    Try adjusting your search term or selecting a different category.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setSelectedCategory('All');
                    }}
                    className="mt-5 rounded-xl border border-[#E9D9BD] bg-[#FAF8F3] px-4 py-2 text-sm font-semibold text-[#4F1919] hover:bg-[#E9D9BD]/50"
                  >
                    Reset Filters
                  </button>
                </>
              )}
            </div>
          ) : (
            <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {filteredProjects.map((project) => (
                <ProjectCard
                  key={project.id}
                  project={project}
                  onSelect={setActiveProject}
                />
              ))}
            </div>
          )}
        </section>

        <ContactSection settings={settings} />
      </main>

      <Footer
        settings={settings}
        onSelectCategory={(category) => setSelectedCategory(category)}
        onNavigateAdmin={onNavigateAdmin}
      />

      <ProjectModal
        project={activeProject}
        onClose={() => setActiveProject(null)}
      />
    </div>
  );
}
