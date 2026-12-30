import { BarChart3, Film, Layers, Users } from 'lucide-react';

interface AboutSectionProps {
  heading: string;
  subheading: string;
  body: string;
}

const PILLARS = [
  {
    icon: Layers,
    title: 'Full-Stack Execution',
    description:
      'Branding, performance marketing, UGC/video production, social systems, and web development under one roof.',
  },
  {
    icon: BarChart3,
    title: 'Revenue-First Metrics',
    description:
      'Decisions anchored to pipeline and conversions rather than vanity impressions.',
  },
  {
    icon: Film,
    title: 'Web & Content Craft',
    description:
      'Responsive, speed-optimized websites paired with motion graphics, color grading, and creator-led video.',
  },
  {
    icon: Users,
    title: 'Multidisciplinary Team',
    description:
      'Backed by specialists spanning growth strategy, design, video production, and social operations.',
  },
];

export function AboutSection({ heading, subheading, body }: AboutSectionProps) {
  return (
    <section id="about" className="border-t border-[#E9D9BD] bg-[#FAF8F3] py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <span className="inline-flex items-center rounded-full border border-[#4F1919]/20 bg-[#E9D9BD]/60 px-3.5 py-1 text-xs font-bold tracking-wider text-[#4F1919] uppercase">
              About Us
            </span>
            <h2 className="font-display mt-4 text-3xl font-extrabold tracking-tight text-[#4F1919] sm:text-4xl">
              {heading}
            </h2>
            <p className="mt-3 text-base font-semibold leading-relaxed text-[#4F1919]/85">
              {subheading}
            </p>
            <p className="mt-4 whitespace-pre-line text-base leading-relaxed text-[#211C1C]/80">
              {body}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:col-span-7">
            {PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <div
                  key={pillar.title}
                  className="rounded-2xl border border-[#E9D9BD] bg-white p-6 transition-all duration-300 hover:-translate-y-1 hover:border-[#4F1919]/35 hover:shadow-md"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#4F1919] text-[#D4A62A]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="font-display mt-4 text-lg font-bold text-[#4F1919]">
                    {pillar.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#211C1C]/75">
                    {pillar.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
