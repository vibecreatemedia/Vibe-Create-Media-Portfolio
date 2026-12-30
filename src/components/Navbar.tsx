import { Menu, ShieldCheck, X } from 'lucide-react';
import { useState } from 'react';
import { BrandLogo } from './BrandLogo';

interface NavbarProps {
  onNavigateAdmin: () => void;
}

const NAV_LINKS = [
  { label: 'Home', href: '#top' },
  { label: 'About Us', href: '#about' },
  { label: 'Our Services', href: '#services' },
  { label: 'Our Projects', href: '#projects' },
  { label: 'Contact Us', href: '#contact' },
];

export function Navbar({ onNavigateAdmin }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-[#E9D9BD] bg-[#FAF8F3]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
        <a href="#top" className="focus:outline-none">
          <BrandLogo />
        </a>

        <nav className="hidden items-center gap-7 lg:flex" aria-label="Primary">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="text-sm font-medium text-[#211C1C]/80 transition-colors hover:text-[#4F1919]"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-3 lg:flex">
          <button
            type="button"
            onClick={onNavigateAdmin}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E9D9BD] bg-white px-3.5 py-2 text-xs font-semibold text-[#4F1919] transition hover:border-[#4F1919]/30 hover:bg-[#E9D9BD]/40"
          >
            <ShieldCheck className="h-3.5 w-3.5 text-[#D4A62A]" />
            Admin
          </button>
          <a
            href="#contact"
            className="rounded-lg bg-[#4F1919] px-5 py-2.5 text-sm font-semibold text-[#FAF8F3] shadow-sm transition hover:bg-[#3B1212]"
          >
            Get a Quote
          </a>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="inline-flex items-center justify-center rounded-lg p-2 text-[#4F1919] hover:bg-[#E9D9BD]/50 lg:hidden"
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-[#E9D9BD] bg-[#FAF8F3] px-4 py-4 lg:hidden">
          <div className="flex flex-col gap-2">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-[#211C1C] hover:bg-[#E9D9BD]/50"
              >
                {link.label}
              </a>
            ))}
            <a
              href="#contact"
              onClick={() => setMobileOpen(false)}
              className="mt-1 rounded-lg bg-[#4F1919] px-4 py-2.5 text-center text-sm font-semibold text-[#FAF8F3]"
            >
              Get a Quote
            </a>
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onNavigateAdmin();
              }}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#E9D9BD] bg-white px-3 py-2 text-sm font-semibold text-[#4F1919]"
            >
              <ShieldCheck className="h-4 w-4 text-[#D4A62A]" />
              Admin Dashboard
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
