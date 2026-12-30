import {
  CheckCircle2,
  Facebook,
  Instagram,
  Linkedin,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Send,
  Twitter,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { submitContact } from '../lib/api';
import type { SiteSettings } from '../types';

interface ContactSectionProps {
  settings: SiteSettings;
}

export function ContactSection({ settings }: ContactSectionProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setSubmitting(true);

    try {
      const res = await submitContact({ name, email, company, subject, message });
      setSuccess(res.message);
      setName('');
      setEmail('');
      setCompany('');
      setSubject('');
      setMessage('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send message. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section id="contact" className="border-t border-[#E9D9BD] bg-[#E9D9BD]/40 py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <span className="inline-flex items-center rounded-full border border-[#4F1919]/20 bg-[#FAF8F3] px-3.5 py-1 text-xs font-bold tracking-wider text-[#4F1919] uppercase">
              Contact Us
            </span>
            <h2 className="font-display mt-4 text-3xl font-extrabold tracking-tight text-[#4F1919] sm:text-4xl">
              Let&apos;s Build Your Next Digital Experience
            </h2>
            <p className="mt-4 text-base leading-relaxed text-[#211C1C]/80">
              Ready to launch a high-converting website or scale your digital marketing? Reach out
              to {settings.contact_company} directly or send us your project requirements.
            </p>

            <div className="mt-8 space-y-5">
              <div className="flex items-start gap-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#4F1919] text-[#D4A62A]">
                  <Phone className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs font-bold tracking-wider text-[#4F1919]/70 uppercase">
                    Contact Number
                  </p>
                  <a
                    href={`tel:${settings.contact_phone.replace(/\s+/g, '')}`}
                    className="mt-0.5 text-sm font-semibold text-[#211C1C] hover:text-[#4F1919]"
                  >
                    {settings.contact_phone}
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#4F1919] text-[#D4A62A]">
                  <Mail className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs font-bold tracking-wider text-[#4F1919]/70 uppercase">
                    Email Address
                  </p>
                  <a
                    href={`mailto:${settings.contact_email}`}
                    className="mt-0.5 text-sm font-semibold text-[#211C1C] hover:text-[#4F1919]"
                  >
                    {settings.contact_email}
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#4F1919] text-[#D4A62A]">
                  <MapPin className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs font-bold tracking-wider text-[#4F1919]/70 uppercase">
                    Agency Location
                  </p>
                  <p className="mt-0.5 text-sm font-semibold text-[#211C1C]">
                    {settings.contact_company} &mdash; {settings.contact_address}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <a
                href={settings.contact_whatsapp}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-[#4F1919] px-5 py-3 text-sm font-bold text-[#FAF8F3] shadow-sm transition hover:bg-[#3B1212]"
              >
                <MessageCircle className="h-4 w-4 text-[#D4A62A]" />
                Chat on WhatsApp
              </a>

              <div className="flex items-center gap-2">
                {settings.social_instagram && (
                  <a
                    href={settings.social_instagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Instagram"
                    className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#4F1919]/20 bg-[#FAF8F3] text-[#4F1919] transition hover:bg-[#4F1919] hover:text-[#FAF8F3]"
                  >
                    <Instagram className="h-4 w-4" />
                  </a>
                )}
                {settings.social_linkedin && (
                  <a
                    href={settings.social_linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="LinkedIn"
                    className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#4F1919]/20 bg-[#FAF8F3] text-[#4F1919] transition hover:bg-[#4F1919] hover:text-[#FAF8F3]"
                  >
                    <Linkedin className="h-4 w-4" />
                  </a>
                )}
                {settings.social_twitter && (
                  <a
                    href={settings.social_twitter}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="X"
                    className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#4F1919]/20 bg-[#FAF8F3] text-[#4F1919] transition hover:bg-[#4F1919] hover:text-[#FAF8F3]"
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
                    className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#4F1919]/20 bg-[#FAF8F3] text-[#4F1919] transition hover:bg-[#4F1919] hover:text-[#FAF8F3]"
                  >
                    <Facebook className="h-4 w-4" />
                  </a>
                )}
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <form
              onSubmit={handleSubmit}
              className="rounded-2xl border border-[#E9D9BD] bg-[#FAF8F3] p-6 shadow-sm sm:p-8"
            >
              <h3 className="font-display text-xl font-bold text-[#4F1919]">
                Request a Quote / Send Inquiry
              </h3>
              <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="contact-name" className="block text-sm font-semibold text-[#211C1C]">
                    Full Name <span className="text-[#4F1919]">*</span>
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name"
                    className="mt-1.5 w-full rounded-xl border border-[#E9D9BD] bg-white px-4 py-2.5 text-sm text-[#211C1C] outline-none transition focus:border-[#4F1919]"
                  />
                </div>
                <div>
                  <label htmlFor="contact-email" className="block text-sm font-semibold text-[#211C1C]">
                    Email Address <span className="text-[#4F1919]">*</span>
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@company.com"
                    className="mt-1.5 w-full rounded-xl border border-[#E9D9BD] bg-white px-4 py-2.5 text-sm text-[#211C1C] outline-none transition focus:border-[#4F1919]"
                  />
                </div>
                <div>
                  <label htmlFor="contact-company" className="block text-sm font-semibold text-[#211C1C]">
                    Company / Business Name
                  </label>
                  <input
                    id="contact-company"
                    type="text"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder="Optional"
                    className="mt-1.5 w-full rounded-xl border border-[#E9D9BD] bg-white px-4 py-2.5 text-sm text-[#211C1C] outline-none transition focus:border-[#4F1919]"
                  />
                </div>
                <div>
                  <label htmlFor="contact-subject" className="block text-sm font-semibold text-[#211C1C]">
                    Service Needed
                  </label>
                  <input
                    id="contact-subject"
                    type="text"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="e.g., Website Development, Digital Marketing"
                    className="mt-1.5 w-full rounded-xl border border-[#E9D9BD] bg-white px-4 py-2.5 text-sm text-[#211C1C] outline-none transition focus:border-[#4F1919]"
                  />
                </div>
              </div>

              <div className="mt-5">
                <label htmlFor="contact-message" className="block text-sm font-semibold text-[#211C1C]">
                  Project Details <span className="text-[#4F1919]">*</span>
                </label>
                <textarea
                  id="contact-message"
                  rows={4}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Tell us about your website requirements, timeline, or marketing goals..."
                  className="mt-1.5 w-full rounded-xl border border-[#E9D9BD] bg-white px-4 py-2.5 text-sm text-[#211C1C] outline-none transition focus:border-[#4F1919]"
                />
              </div>

              {error && (
                <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
                  {error}
                </div>
              )}

              {success && (
                <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                  {success}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#4F1919] px-6 py-3.5 text-sm font-bold text-[#FAF8F3] shadow-sm transition hover:bg-[#3B1212] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
              >
                <Send className="h-4 w-4 text-[#D4A62A]" />
                {submitting ? 'Sending Message...' : 'Send Inquiry'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
