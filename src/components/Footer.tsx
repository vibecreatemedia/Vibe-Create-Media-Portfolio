import { Facebook, Globe, Instagram, Linkedin, Mail, ShieldCheck, Twitter } from 'lucide-react';
import { PROJECT_CATEGORIES, type SiteSettings } from '../types';
import { BrandLogo } from './BrandLogo';

interface FooterProps {
  settings: SiteSettings;
  onSelectCategory: (category: string) => void;
  onNavigateAdmin: () => void;
}

export function Footer({ settings, onSelectCategory, onNavigateAdmin }: FooterProps) {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-[#3B1212] bg-[#4F1919] text-[#E9D9BD]">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          <div className="md:col-span-4">
            <BrandLogo dark />
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-[#E9D9BD]/85">
              A Digital Marketing and Website Development Agency crafting high-converting websites,
              e-commerce storefronts, and scalable growth systems.
            </p>
            <div className="mt-6 flex items-center gap-3">
              {settings.social_linkedin && (
                <a
                  href={settings.social_linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="LinkedIn"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E9D9BD]/25 bg-[#3B1212] text-[#E9D9BD] transition hover:border-[#D4A62A] hover:text-[#D4A62A]"
                >
                  <Linkedin className="h-4 w-4" />
                </a>
              )}
              {settings.social_instagram && (
                <a
                  href={settings.social_instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E9D9BD]/25 bg-[#3B1212] text-[#E9D9BD] transition hover:border-[#D4A62A] hover:text-[#D4A62A]"
                >
                  <Instagram className="h-4 w-4" />
                </a>
              )}
              {settings.social_twitter && (
                <a
                  href={settings.social_twitter}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="X"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E9D9BD]/25 bg-[#3B1212] text-[#E9D9BD] transition hover:border-[#D4A62A] hover:text-[#D4A62A]"
                >
                  <Twitter className="h-4 w-4" />
                </a>
              )}
              {settings.social_facebook && (
                <a
                  href={settings.social_facebook}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Facebook"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E9D9BD]/25 bg-[#3B1212] text-[#E9D9BD] transition hover:border-[#D4A62A] hover:text-[#D4A62A]"
                >
                  <Facebook className="h-4 w-4" />
                </a>
              )}
              <a
                href={`mailto:${settings.contact_email}`}
                aria-label="Email Vibe Create Media"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E9D9BD]/25 bg-[#3B1212] text-[#E9D9BD] transition hover:border-[#D4A62A] hover:text-[#D4A62A]"
              >
                <Mail className="h-4 w-4" />
              </a>
            </div>
          </div>

          <div className="md:col-span-3">
            <h3 className="text-xs font-bold tracking-wider text-[#D4A62A] uppercase">
              Navigation
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <a href="#top" className="text-[#E9D9BD]/85 transition hover:text-[#FAF8F3]">
                  Home
                </a>
              </li>
              <li>
                <a href="#about" className="text-[#E9D9BD]/85 transition hover:text-[#FAF8F3]">
                  About Us
                </a>
              </li>
              <li>
                <a href="#services" className="text-[#E9D9BD]/85 transition hover:text-[#FAF8F3]">
                  Our Services
                </a>
              </li>
              <li>
                <a href="#projects" className="text-[#E9D9BD]/85 transition hover:text-[#FAF8F3]">
                  Our Projects
                </a>
              </li>
              <li>
                <a href="#contact" className="text-[#E9D9BD]/85 transition hover:text-[#FAF8F3]">
                  Contact Us
                </a>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onNavigateAdmin}
                  className="inline-flex items-center gap-1.5 text-[#D4A62A] transition hover:underline"
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Admin Dashboard
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-5">
            <h3 className="text-xs font-bold tracking-wider text-[#D4A62A] uppercase">
              Website Categories
            </h3>
            <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2.5 text-sm">
              {PROJECT_CATEGORIES.map((category) => (
                <a
                  key={category}
                  href="#projects"
                  onClick={() => onSelectCategory(category)}
                  className="inline-flex items-center gap-1.5 text-[#E9D9BD]/85 transition hover:text-[#FAF8F3]"
                >
                  <Globe className="h-3.5 w-3.5 text-[#D4A62A]" />
                  <span className="truncate">{category}</span>
                </a>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-[#E9D9BD]/15 pt-8 text-xs text-[#E9D9BD]/70 sm:flex-row">
          <p>&copy; {year} {settings.contact_company}. All rights reserved.</p>
          <p>Creatives &bull; Ads &bull; Web Development &bull; Digital Marketing</p>
        </div>
      </div>
    </footer>
  );
}
