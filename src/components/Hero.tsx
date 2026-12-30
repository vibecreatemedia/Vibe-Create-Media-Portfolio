import { ArrowRight, CheckCircle2, Globe, Layers, TrendingUp } from 'lucide-react';

interface HeroProps {
  heading: string;
  subheading: string;
  totalProjects: number;
}

export function Hero({ heading, subheading, totalProjects }: HeroProps) {
  return (
    <section
      id="top"
      className="relative overflow-hidden bg-[#4F1919] text-[#FAF8F3]"
    >
      <div className="mx-auto max-w-7xl px-4 py-18 sm:px-6 sm:py-24 lg:px-8 lg:py-28">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
          <div className="animate-fade-up lg:col-span-7">
            <div className="mb-6 inline-flex items-center gap-2.5 rounded-full border border-[#D4A62A]/40 bg-[#FAF8F3]/10 px-4 py-1.5">
              <span className="h-2 w-2 rounded-full bg-[#D4A62A]" />
              <span className="text-xs font-semibold tracking-wider text-[#E9D9BD] uppercase">
                Digital Marketing &amp; Web Development Agency
              </span>
            </div>

            <h1 className="font-display text-4xl font-extrabold tracking-tight text-[#FAF8F3] sm:text-5xl lg:text-[3.4rem] lg:leading-[1.12]">
              {heading}
            </h1>

            <p className="mt-6 max-w-2xl text-base leading-relaxed text-[#E9D9BD] sm:text-lg">
              {subheading}
            </p>

            <div className="mt-9 flex flex-col gap-4 sm:flex-row">
              <a
                href="#projects"
                className="group inline-flex items-center justify-center gap-2 rounded-xl bg-[#D4A62A] px-7 py-3.5 text-sm font-bold text-[#211C1C] shadow-md transition-all hover:-translate-y-0.5 hover:bg-[#e0b43b]"
              >
                Explore Our Work
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </a>
              <a
                href="#contact"
                className="inline-flex items-center justify-center rounded-xl border border-[#E9D9BD]/50 bg-transparent px-7 py-3.5 text-sm font-semibold text-[#FAF8F3] transition hover:border-[#FAF8F3] hover:bg-[#FAF8F3]/10"
              >
                Contact Us
              </a>
            </div>
          </div>

          {/* Clean architectural visual representing web development & digital creativity */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-[#E9D9BD]/25 bg-[#3B1212] p-6 shadow-2xl">
              <div className="flex items-center justify-between border-b border-[#E9D9BD]/15 pb-4">
                <div className="flex items-center gap-3">
                  <div className="h-11 w-11 overflow-hidden rounded-xl border border-[#D4A62A]/40 bg-black">
                    <img
                      src="/logo.jpg"
                      alt="Vibe Create Media"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div>
                    <p className="font-display text-sm font-bold text-[#FAF8F3]">
                      Vibe Create Media
                    </p>
                    <p className="text-xs text-[#E9D9BD]/80">
                      Creatives &bull; Ads &bull; Web &bull; Growth
                    </p>
                  </div>
                </div>
                <span className="rounded-full bg-[#D4A62A]/20 px-3 py-1 text-xs font-semibold text-[#D4A62A]">
                  {totalProjects} Live Sites
                </span>
              </div>

              <div className="mt-5 space-y-3.5">
                <div className="flex items-start gap-3 rounded-xl border border-[#E9D9BD]/15 bg-[#4F1919] p-4">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#E9D9BD] text-[#4F1919]">
                    <Globe className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-[#FAF8F3]">Custom Web Architecture</p>
                    <p className="mt-0.5 text-xs text-[#E9D9BD]/80">
                      Responsive corporate, e-commerce &amp; service websites built for conversion.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 rounded-xl border border-[#E9D9BD]/15 bg-[#4F1919] p-4">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#D4A62A] text-[#211C1C]">
                    <TrendingUp className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-[#FAF8F3]">Performance &amp; SEO Growth</p>
                    <p className="mt-0.5 text-xs text-[#E9D9BD]/80">
                      Data-backed digital marketing and search visibility for measurable ROI.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 rounded-xl border border-[#E9D9BD]/15 bg-[#4F1919] p-4">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#FAF8F3] text-[#4F1919]">
                    <Layers className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-[#FAF8F3]">End-to-End Delivery</p>
                    <p className="mt-0.5 text-xs text-[#E9D9BD]/80">
                      From brand design to live deployment &amp; ongoing digital support.
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-[#E9D9BD]/15 pt-4 text-xs text-[#E9D9BD]">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#D4A62A]" />
                  Production-Ready Websites
                </span>
                <a href="#projects" className="font-semibold text-[#D4A62A] hover:underline">
                  View Portfolio &rarr;
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
