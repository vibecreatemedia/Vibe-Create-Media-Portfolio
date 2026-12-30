import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import bcrypt from 'bcryptjs';
import {
  PROJECT_CATEGORIES,
  type ContactRecord,
  type ProjectCategory,
  type ProjectRecord,
  type ServiceRecord,
  type SiteSettings,
} from './types.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
export const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');
const DB_PATH = path.join(DATA_DIR, 'portfolio.db');

fs.mkdirSync(UPLOADS_DIR, { recursive: true });

export const db = new DatabaseSync(DB_PATH);

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS projects (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    url TEXT NOT NULL UNIQUE,
    normalized_url TEXT NOT NULL UNIQUE,
    description TEXT NOT NULL,
    features TEXT NOT NULL DEFAULT '[]',
    category TEXT NOT NULL,
    technologies TEXT NOT NULL DEFAULT '[]',
    screenshot_url TEXT NOT NULL DEFAULT '',
    is_featured INTEGER NOT NULL DEFAULT 0,
    is_active INTEGER NOT NULL DEFAULT 1,
    display_order INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS services (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    icon TEXT NOT NULL DEFAULT 'Globe',
    display_order INTEGER NOT NULL DEFAULT 0,
    is_active INTEGER NOT NULL DEFAULT 1
  );

  CREATE TABLE IF NOT EXISTS site_settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS admins (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS contacts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    company TEXT NOT NULL DEFAULT '',
    subject TEXT NOT NULL DEFAULT '',
    message TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
`);

// Safe migration for existing databases missing is_active
const projectCols = db.prepare('PRAGMA table_info(projects)').all() as { name: string }[];
if (!projectCols.some((c) => c.name === 'is_active')) {
  db.exec('ALTER TABLE projects ADD COLUMN is_active INTEGER NOT NULL DEFAULT 1');
}

export function ensureDefaultAdmin(): void {
  const row = db.prepare('SELECT COUNT(*) as count FROM admins').get() as { count: number };
  if (row.count === 0) {
    const username = (process.env.ADMIN_USERNAME || 'admin').trim();
    const password = process.env.ADMIN_PASSWORD || 'VibeCreate@2026';
    const hash = bcrypt.hashSync(password, 12);
    db.prepare('INSERT INTO admins (username, password_hash, created_at) VALUES (?, ?, ?)').run(
      username,
      hash,
      new Date().toISOString()
    );
  }
}

export function ensureDefaultServices(): void {
  const row = db.prepare('SELECT COUNT(*) as count FROM services').get() as { count: number };
  if (row.count === 0) {
    const defaults = [
      {
        title: 'Website Development',
        description:
          'Custom, fast-loading, and responsive corporate websites engineered to convert visitors into qualified leads and loyal clients.',
        icon: 'Code2',
        order: 1,
      },
      {
        title: 'E-commerce Website Development',
        description:
          'High-converting online storefronts with seamless product discovery, mobile checkout flows, and scalable catalog architecture.',
        icon: 'ShoppingBag',
        order: 2,
      },
      {
        title: 'Digital Marketing',
        description:
          'Revenue-first performance marketing and campaign systems designed to drive measurable pipeline growth and ROI.',
        icon: 'TrendingUp',
        order: 3,
      },
      {
        title: 'Social Media Management',
        description:
          'Consistent brand storytelling, creator-led reels, and strategic content calendars built to grow authority and engagement.',
        icon: 'Share2',
        order: 4,
      },
      {
        title: 'SEO Optimization',
        description:
          'Technical SEO foundations, local search visibility, and structured content architecture to capture high-intent organic traffic.',
        icon: 'Search',
        order: 5,
      },
      {
        title: 'Branding & Creative Design',
        description:
          'Distinctive visual identities, UI/UX systems, and creative assets that position your business as an industry leader.',
        icon: 'Palette',
        order: 6,
      },
      {
        title: 'AI-powered Digital Solutions',
        description:
          'Intelligent automation, smart customer workflows, and modern AI integrations tailored to streamline business operations.',
        icon: 'Sparkles',
        order: 7,
      },
    ];
    const stmt = db.prepare(
      'INSERT INTO services (title, description, icon, display_order, is_active) VALUES (?, ?, ?, ?, 1)'
    );
    for (const s of defaults) {
      stmt.run(s.title, s.description, s.icon, s.order);
    }
  }
}

export const DEFAULT_SETTINGS: SiteSettings = {
  hero_heading: 'We Build Digital Experiences That Grow Businesses.',
  hero_subheading:
    'Vibe Create Media is a website development and digital marketing agency crafting high-converting websites, e-commerce platforms, and measurable growth systems.',
  about_heading: 'About Vibe Create Media',
  about_subheading:
    'A revenue-first growth, branding, and web development partner built to replace generic agency playbooks with measurable systems.',
  about_body:
    'At Vibe Create Media, we treat growth as an engineered system rather than a collection of disconnected campaigns. Every engagement follows a three-step loop—Research (behavioral audits, competitive teardowns, and psychographic mapping), Strategy (revenue-linked blueprints), and Execution (rapid shipping and continuous iteration)—so creative, performance, and engineering stay aligned without handoff friction. From high-converting web architecture and SEO foundations to UGC pipelines and retention-focused marketing, we build digital assets designed to scale brands from early traction to ₹100Cr+ milestones.',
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

export function ensureDefaultSettings(): void {
  const stmt = db.prepare('INSERT OR IGNORE INTO site_settings (key, value) VALUES (?, ?)');
  for (const [key, value] of Object.entries(DEFAULT_SETTINGS)) {
    stmt.run(key, value);
  }
}

ensureDefaultAdmin();
ensureDefaultServices();
ensureDefaultSettings();

export function getSiteSettings(): SiteSettings {
  const rows = db.prepare('SELECT key, value FROM site_settings').all() as {
    key: string;
    value: string;
  }[];
  const map: Record<string, string> = { ...DEFAULT_SETTINGS };
  for (const r of rows) {
    map[r.key] = r.value;
  }
  return map as unknown as SiteSettings;
}

export function updateSiteSettings(partial: Partial<SiteSettings>): SiteSettings {
  const stmt = db.prepare(
    'INSERT INTO site_settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value'
  );
  for (const [key, value] of Object.entries(partial)) {
    if (key in DEFAULT_SETTINGS && typeof value === 'string') {
      stmt.run(key, value.trim());
    }
  }
  return getSiteSettings();
}

interface RawProjectRow {
  id: number;
  name: string;
  url: string;
  normalized_url: string;
  description: string;
  features: string;
  category: string;
  technologies: string;
  screenshot_url: string;
  is_featured: number;
  is_active?: number;
  display_order: number;
  created_at: string;
  updated_at: string;
}

function safeJsonArray(value: string): string[] {
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.map((item) => String(item).trim()).filter(Boolean) : [];
  } catch {
    return [];
  }
}

export function mapProjectRow(row: RawProjectRow): ProjectRecord {
  const category = PROJECT_CATEGORIES.includes(row.category as ProjectCategory)
    ? (row.category as ProjectCategory)
    : 'Other Projects';

  return {
    id: row.id,
    name: row.name,
    url: row.url,
    description: row.description,
    features: safeJsonArray(row.features),
    category,
    technologies: safeJsonArray(row.technologies),
    screenshotUrl: row.screenshot_url || '',
    isFeatured: Boolean(row.is_featured),
    isActive: row.is_active === undefined ? true : Boolean(row.is_active),
    displayOrder: row.display_order,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapServiceRow(row: {
  id: number;
  title: string;
  description: string;
  icon: string;
  display_order: number;
  is_active: number;
}): ServiceRecord {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    icon: row.icon,
    displayOrder: row.display_order,
    isActive: Boolean(row.is_active),
  };
}

export function mapContactRow(row: {
  id: number;
  name: string;
  email: string;
  company: string;
  subject: string;
  message: string;
  created_at: string;
}): ContactRecord {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    company: row.company,
    subject: row.subject,
    message: row.message,
    createdAt: row.created_at,
  };
}
