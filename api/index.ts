import crypto from 'node:crypto';
import { neon } from '@neondatabase/serverless';
import { del, put } from '@vercel/blob';
import bcrypt from 'bcryptjs';
import cors from 'cors';
import express, { type NextFunction, type Request, type Response } from 'express';
import helmet from 'helmet';
import jwt from 'jsonwebtoken';
import multer from 'multer';
import { PROJECT_CATEGORIES, SEED_PROJECTS, SEED_SERVICES, SEED_SETTINGS } from './seedData.js';

type ProjectCategory = (typeof PROJECT_CATEGORIES)[number];

interface AuthPayload {
  sub: number;
  username: string;
}

interface AuthenticatedRequest extends Request {
  admin?: AuthPayload;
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
  is_featured: boolean;
  is_active: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
}

interface RawServiceRow {
  id: number;
  title: string;
  description: string;
  icon: string;
  display_order: number;
  is_active: boolean;
}

interface RawContactRow {
  id: number;
  name: string;
  email: string;
  company: string;
  subject: string;
  message: string;
  created_at: string;
}

function getJwtSecret(): string | null {
  const secret = (process.env.JWT_SECRET || '').trim();
  return secret.length > 0 ? secret : null;
}

function hasDatabase(): boolean {
  return Boolean((process.env.DATABASE_URL || '').trim());
}

function hasBlob(): boolean {
  return Boolean((process.env.BLOB_READ_WRITE_TOKEN || '').trim());
}

function getSql() {
  const url = (process.env.DATABASE_URL || '').trim();
  if (!url) {
    throw new Error('DATABASE_URL is not configured.');
  }
  return neon(url);
}

function safeEqual(a: string, b: string): boolean {
  const ha = crypto.createHash('sha256').update(a).digest();
  const hb = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(ha, hb);
}

function validateAndNormalizeUrl(rawUrl: string): {
  valid: boolean;
  url?: string;
  normalizedUrl?: string;
  error?: string;
} {
  const trimmed = rawUrl.trim();
  if (!trimmed) return { valid: false, error: 'Website URL is required.' };
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { valid: false, error: 'Please enter a valid URL including https:// or http://' };
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { valid: false, error: 'URL must start with https:// or http://' };
  }
  const host = parsed.hostname.toLowerCase();
  if (!host || (!host.includes('.') && host !== 'localhost')) {
    return { valid: false, error: 'Please enter a valid domain name.' };
  }
  const normalizedPathname = parsed.pathname.replace(/\/+$/, '') || '';
  return {
    valid: true,
    url: parsed.toString(),
    normalizedUrl: `${parsed.protocol}//${host}${parsed.port ? `:${parsed.port}` : ''}${normalizedPathname}${parsed.search}`,
  };
}

function parseStringList(input: unknown): string[] {
  if (Array.isArray(input)) {
    return Array.from(new Set(input.map((item) => String(item).trim()).filter(Boolean)));
  }
  if (typeof input === 'string') {
    return Array.from(
      new Set(
        input
          .split(/[\n,]+/)
          .map((item) => item.trim())
          .filter(Boolean)
      )
    );
  }
  return [];
}

function normalizeCategory(category: unknown): ProjectCategory {
  const value = String(category || '').trim();
  return PROJECT_CATEGORIES.includes(value as ProjectCategory)
    ? (value as ProjectCategory)
    : 'Other Projects';
}

function safeJsonArray(value: string): string[] {
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.map((item) => String(item).trim()).filter(Boolean) : [];
  } catch {
    return [];
  }
}

function mapProjectRow(row: RawProjectRow) {
  return {
    id: Number(row.id),
    name: row.name,
    url: row.url,
    description: row.description,
    features: safeJsonArray(row.features),
    category: normalizeCategory(row.category),
    technologies: safeJsonArray(row.technologies),
    screenshotUrl: row.screenshot_url || '',
    isFeatured: Boolean(row.is_featured),
    isActive: row.is_active === undefined ? true : Boolean(row.is_active),
    displayOrder: Number(row.display_order),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapServiceRow(row: RawServiceRow) {
  return {
    id: Number(row.id),
    title: row.title,
    description: row.description,
    icon: row.icon,
    displayOrder: Number(row.display_order),
    isActive: Boolean(row.is_active),
  };
}

function mapContactRow(row: RawContactRow) {
  return {
    id: Number(row.id),
    name: row.name,
    email: row.email,
    company: row.company,
    subject: row.subject,
    message: row.message,
    createdAt: row.created_at,
  };
}

let initPromise: Promise<void> | null = null;

async function ensureSchema(): Promise<void> {
  if (!hasDatabase()) return;
  if (!initPromise) {
    initPromise = (async () => {
      const sql = getSql();
      await sql`
        CREATE TABLE IF NOT EXISTS projects (
          id SERIAL PRIMARY KEY,
          name TEXT NOT NULL,
          url TEXT NOT NULL UNIQUE,
          normalized_url TEXT NOT NULL UNIQUE,
          description TEXT NOT NULL,
          features TEXT NOT NULL DEFAULT '[]',
          category TEXT NOT NULL,
          technologies TEXT NOT NULL DEFAULT '[]',
          screenshot_url TEXT NOT NULL DEFAULT '',
          is_featured BOOLEAN NOT NULL DEFAULT FALSE,
          is_active BOOLEAN NOT NULL DEFAULT TRUE,
          display_order INTEGER NOT NULL DEFAULT 0,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        )
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS services (
          id SERIAL PRIMARY KEY,
          title TEXT NOT NULL,
          description TEXT NOT NULL,
          icon TEXT NOT NULL DEFAULT 'Globe',
          display_order INTEGER NOT NULL DEFAULT 0,
          is_active BOOLEAN NOT NULL DEFAULT TRUE
        )
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS site_settings (
          key TEXT PRIMARY KEY,
          value TEXT NOT NULL
        )
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS admins (
          id SERIAL PRIMARY KEY,
          username TEXT NOT NULL UNIQUE,
          password_hash TEXT NOT NULL,
          created_at TEXT NOT NULL
        )
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS contacts (
          id SERIAL PRIMARY KEY,
          name TEXT NOT NULL,
          email TEXT NOT NULL,
          company TEXT NOT NULL DEFAULT '',
          subject TEXT NOT NULL DEFAULT '',
          message TEXT NOT NULL,
          created_at TEXT NOT NULL
        )
      `;

      const adminCount = (await sql`SELECT COUNT(*)::int AS count FROM admins`) as {
        count: number;
      }[];
      if (adminCount[0].count === 0) {
        const username = (process.env.ADMIN_USERNAME || '').trim();
        const password = process.env.ADMIN_PASSWORD || '';
        if (username && password) {
          const hash = bcrypt.hashSync(password, 12);
          await sql`
            INSERT INTO admins (username, password_hash, created_at)
            VALUES (${username}, ${hash}, ${new Date().toISOString()})
            ON CONFLICT (username) DO NOTHING
          `;
        }
      }

      const projCount = (await sql`SELECT COUNT(*)::int AS count FROM projects`) as {
        count: number;
      }[];
      if (projCount[0].count === 0) {
        for (const p of SEED_PROJECTS) {
          await sql`
            INSERT INTO projects (
              name, url, normalized_url, description, features, category,
              technologies, screenshot_url, is_featured, is_active, display_order, created_at, updated_at
            ) VALUES (
              ${p.name}, ${p.url}, ${p.normalizedUrl}, ${p.description},
              ${JSON.stringify(p.features)}, ${p.category}, ${JSON.stringify(p.technologies)},
              ${p.screenshotUrl}, ${p.isFeatured}, ${p.isActive}, ${p.displayOrder},
              ${p.createdAt}, ${p.updatedAt}
            )
            ON CONFLICT (normalized_url) DO NOTHING
          `;
        }
      }

      const svcCount = (await sql`SELECT COUNT(*)::int AS count FROM services`) as {
        count: number;
      }[];
      if (svcCount[0].count === 0) {
        for (const s of SEED_SERVICES) {
          await sql`
            INSERT INTO services (title, description, icon, display_order, is_active)
            VALUES (${s.title}, ${s.description}, ${s.icon}, ${s.displayOrder}, ${s.isActive})
          `;
        }
      }

      for (const [key, value] of Object.entries(SEED_SETTINGS)) {
        await sql`
          INSERT INTO site_settings (key, value)
          VALUES (${key}, ${value})
          ON CONFLICT (key) DO NOTHING
        `;
      }
    })().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  await initPromise;
}

async function getSettingsFromDb(): Promise<Record<string, string>> {
  const sql = getSql();
  const rows = (await sql`SELECT key, value FROM site_settings`) as {
    key: string;
    value: string;
  }[];
  const map: Record<string, string> = { ...SEED_SETTINGS };
  for (const r of rows) {
    map[r.key] = r.value;
  }
  return map;
}

function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const secret = getJwtSecret();
  if (!secret) {
    res.status(503).json({
      error: 'JWT_SECRET environment variable is not configured on Vercel.',
    });
    return;
  }
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  try {
    const decoded = jwt.verify(token, secret);
    if (typeof decoded === 'object' && decoded !== null && 'username' in decoded) {
      req.admin = decoded as unknown as AuthPayload;
      next();
      return;
    }
  } catch {
    // fall through
  }
  res.status(401).json({ error: 'Invalid or expired session. Please sign in again.' });
}

function requireDatabase(_req: Request, res: Response, next: NextFunction): void {
  if (!hasDatabase()) {
    res.status(503).json({
      error:
        'Database is not connected yet. Connect Neon Postgres in Vercel → Storage (adds DATABASE_URL) and redeploy to save changes permanently.',
    });
    return;
  }
  next();
}

const app = express();
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: false,
  })
);
app.use(cors());
app.use(express.json({ limit: '2mb' }));

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 4 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only PNG, JPG, JPEG, and WEBP image files are allowed.'));
    }
  },
});

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'Vibe Create Media Portfolio API',
    databaseConnected: hasDatabase(),
    blobConnected: hasBlob(),
  });
});

// Public: Site settings & active services
app.get('/api/site', async (_req, res, next) => {
  try {
    if (!hasDatabase()) {
      res.json({ settings: SEED_SETTINGS, services: SEED_SERVICES });
      return;
    }
    await ensureSchema();
    const sql = getSql();
    const [settings, serviceRows] = await Promise.all([
      getSettingsFromDb(),
      sql`SELECT * FROM services WHERE is_active = TRUE ORDER BY display_order ASC, id ASC`,
    ]);
    res.json({
      settings,
      services: (serviceRows as RawServiceRow[]).map(mapServiceRow),
    });
  } catch (err) {
    next(err);
  }
});

// Public: Get active projects
app.get('/api/projects', async (req, res, next) => {
  try {
    const search = String(req.query.search || '').trim().toLowerCase();
    const category = String(req.query.category || '').trim();
    const featured = String(req.query.featured || '').trim();

    let projects;
    if (!hasDatabase()) {
      projects = SEED_PROJECTS.map((p) => ({
        id: p.id,
        name: p.name,
        url: p.url,
        description: p.description,
        features: p.features,
        category: normalizeCategory(p.category),
        technologies: p.technologies,
        screenshotUrl: p.screenshotUrl,
        isFeatured: p.isFeatured,
        isActive: true,
        displayOrder: p.displayOrder,
        createdAt: p.createdAt,
        updatedAt: p.updatedAt,
      }));
    } else {
      await ensureSchema();
      const sql = getSql();
      const rows = (await sql`
        SELECT * FROM projects WHERE is_active = TRUE ORDER BY display_order ASC, id DESC
      `) as RawProjectRow[];
      projects = rows.map(mapProjectRow);
    }

    if (category && category !== 'All') {
      projects = projects.filter((p) => p.category === category);
    }
    if (featured === 'true') {
      projects = projects.filter((p) => p.isFeatured);
    }
    if (search) {
      projects = projects.filter(
        (p) =>
          p.name.toLowerCase().includes(search) ||
          p.description.toLowerCase().includes(search) ||
          p.category.toLowerCase().includes(search) ||
          p.technologies.some((t) => t.toLowerCase().includes(search))
      );
    }

    res.json({ projects, categories: PROJECT_CATEGORIES });
  } catch (err) {
    next(err);
  }
});

// Public: Live statistics
app.get('/api/stats', async (_req, res, next) => {
  try {
    if (!hasDatabase()) {
      const counts = new Map<string, number>();
      let featuredCount = 0;
      for (const p of SEED_PROJECTS) {
        counts.set(p.category, (counts.get(p.category) || 0) + 1);
        if (p.isFeatured) featuredCount += 1;
      }
      const activeCategoriesCount = counts.size;
      res.json({
        totalWebsitesDeveloped: SEED_PROJECTS.length,
        totalProjects: SEED_PROJECTS.length,
        categoriesOfProjects:
          activeCategoriesCount > 0 ? activeCategoriesCount : PROJECT_CATEGORIES.length,
        activeCategoriesCount,
        totalAvailableCategories: PROJECT_CATEGORIES.length,
        featuredCount,
        categoryBreakdown: Array.from(counts.entries()).map(([category, count]) => ({
          category,
          count,
        })),
      });
      return;
    }
    await ensureSchema();
    const sql = getSql();
    const [totalRows, featuredRows, catRows] = await Promise.all([
      sql`SELECT COUNT(*)::int AS count FROM projects WHERE is_active = TRUE`,
      sql`SELECT COUNT(*)::int AS count FROM projects WHERE is_active = TRUE AND is_featured = TRUE`,
      sql`SELECT category, COUNT(*)::int AS count FROM projects WHERE is_active = TRUE GROUP BY category`,
    ]);
    const total = (totalRows as { count: number }[])[0].count;
    const featured = (featuredRows as { count: number }[])[0].count;
    const breakdown = catRows as { category: string; count: number }[];
    const activeCategoriesCount = breakdown.length;
    res.json({
      totalWebsitesDeveloped: total,
      totalProjects: total,
      categoriesOfProjects:
        activeCategoriesCount > 0 ? activeCategoriesCount : PROJECT_CATEGORIES.length,
      activeCategoriesCount,
      totalAvailableCategories: PROJECT_CATEGORIES.length,
      featuredCount: featured,
      categoryBreakdown: breakdown,
    });
  } catch (err) {
    next(err);
  }
});

// Public: Contact inquiry
app.post('/api/contact', requireDatabase, async (req, res, next) => {
  try {
    await ensureSchema();
    const name = String(req.body?.name || '').trim();
    const email = String(req.body?.email || '').trim();
    const company = String(req.body?.company || '').trim();
    const subject = String(req.body?.subject || '').trim();
    const message = String(req.body?.message || '').trim();

    if (!name || !email || !message) {
      res.status(400).json({ error: 'Name, email, and message are required.' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }

    const sql = getSql();
    const inserted = (await sql`
      INSERT INTO contacts (name, email, company, subject, message, created_at)
      VALUES (${name}, ${email}, ${company}, ${subject}, ${message}, ${new Date().toISOString()})
      RETURNING id
    `) as { id: number }[];

    res.status(201).json({
      ok: true,
      id: Number(inserted[0].id),
      message: 'Thank you for reaching out to Vibe Create Media. We will get back to you shortly.',
    });
  } catch (err) {
    next(err);
  }
});

// Auth: Admin login
app.post('/api/auth/login', async (req, res, next) => {
  try {
    const secret = getJwtSecret();
    if (!secret) {
      res.status(503).json({
        error: 'JWT_SECRET environment variable is not configured in Vercel.',
      });
      return;
    }

    const username = String(req.body?.username || '').trim();
    const password = String(req.body?.password || '');

    if (!username || !password) {
      res.status(400).json({ error: 'Username and password are required.' });
      return;
    }

    if (hasDatabase()) {
      await ensureSchema();
      const sql = getSql();
      const rows = (await sql`
        SELECT id, username, password_hash FROM admins WHERE username = ${username} LIMIT 1
      `) as { id: number; username: string; password_hash: string }[];
      const admin = rows[0];
      if (!admin || !bcrypt.compareSync(password, admin.password_hash)) {
        res.status(401).json({ error: 'Invalid username or password.' });
        return;
      }
      const token = jwt.sign({ sub: admin.id, username: admin.username }, secret, {
        expiresIn: '12h',
      });
      res.json({ token, admin: { id: admin.id, username: admin.username } });
      return;
    }

    // Env-only fallback before Neon Postgres is connected (strictly requires Vercel env vars)
    const envUser = (process.env.ADMIN_USERNAME || '').trim();
    const envPass = process.env.ADMIN_PASSWORD || '';
    if (!envUser || !envPass) {
      res.status(503).json({
        error:
          'ADMIN_USERNAME and ADMIN_PASSWORD environment variables are not configured in Vercel.',
      });
      return;
    }

    if (!safeEqual(username, envUser) || !safeEqual(password, envPass)) {
      res.status(401).json({ error: 'Invalid username or password.' });
      return;
    }

    const token = jwt.sign({ sub: 1, username: envUser }, secret, { expiresIn: '12h' });
    res.json({ token, admin: { id: 1, username: envUser } });
  } catch (err) {
    next(err);
  }
});

app.get('/api/auth/me', requireAdmin, (req: AuthenticatedRequest, res) => {
  res.json({ admin: req.admin });
});

app.post('/api/auth/change-password', requireAdmin, requireDatabase, async (req: AuthenticatedRequest, res, next) => {
  try {
    await ensureSchema();
    const currentPassword = String(req.body?.currentPassword || '');
    const newPassword = String(req.body?.newPassword || '');
    if (!currentPassword || newPassword.length < 8) {
      res.status(400).json({
        error: 'Current password is required and new password must be at least 8 characters.',
      });
      return;
    }
    const sql = getSql();
    const rows = (await sql`
      SELECT id, password_hash FROM admins WHERE id = ${req.admin!.sub} LIMIT 1
    `) as { id: number; password_hash: string }[];
    const admin = rows[0];
    if (!admin || !bcrypt.compareSync(currentPassword, admin.password_hash)) {
      res.status(401).json({ error: 'Current password is incorrect.' });
      return;
    }
    const newHash = bcrypt.hashSync(newPassword, 12);
    await sql`UPDATE admins SET password_hash = ${newHash} WHERE id = ${admin.id}`;
    res.json({ ok: true, message: 'Password updated successfully.' });
  } catch (err) {
    next(err);
  }
});

// Admin: Projects
app.get('/api/admin/projects', requireAdmin, async (_req, res, next) => {
  try {
    if (!hasDatabase()) {
      res.json({
        projects: SEED_PROJECTS.map((p) => ({
          id: p.id,
          name: p.name,
          url: p.url,
          description: p.description,
          features: p.features,
          category: normalizeCategory(p.category),
          technologies: p.technologies,
          screenshotUrl: p.screenshotUrl,
          isFeatured: p.isFeatured,
          isActive: p.isActive,
          displayOrder: p.displayOrder,
          createdAt: p.createdAt,
          updatedAt: p.updatedAt,
        })),
      });
      return;
    }
    await ensureSchema();
    const sql = getSql();
    const rows = (await sql`SELECT * FROM projects ORDER BY display_order ASC, id DESC`) as RawProjectRow[];
    res.json({ projects: rows.map(mapProjectRow) });
  } catch (err) {
    next(err);
  }
});

app.post('/api/admin/upload', requireAdmin, upload.single('screenshot'), async (req, res, next) => {
  try {
    if (!hasBlob()) {
      res.status(503).json({
        error:
          'File uploads need Vercel Blob. Connect a Blob store in Vercel → Storage (adds BLOB_READ_WRITE_TOKEN) and redeploy, or paste a direct image URL.',
      });
      return;
    }
    if (!req.file) {
      res.status(400).json({ error: 'No image file uploaded.' });
      return;
    }
    const extMap: Record<string, string> = {
      'image/png': '.png',
      'image/jpeg': '.jpg',
      'image/jpg': '.jpg',
      'image/webp': '.webp',
    };
    const safeExt = extMap[req.file.mimetype] || '.png';
    const filename = `projects/project-${Date.now()}-${crypto.randomBytes(4).toString('hex')}${safeExt}`;
    const blob = await put(filename, req.file.buffer, {
      access: 'public',
      contentType: req.file.mimetype,
    });
    res.status(201).json({ screenshotUrl: blob.url });
  } catch (err) {
    next(err);
  }
});

app.post('/api/admin/fetch-preview', requireAdmin, async (req, res) => {
  if (!hasBlob()) {
    res.status(503).json({
      error:
        'Auto-capture preview needs Vercel Blob. Connect a Blob store in Vercel → Storage and redeploy.',
    });
    return;
  }
  const check = validateAndNormalizeUrl(String(req.body?.url || ''));
  if (!check.valid || !check.url) {
    res.status(400).json({ error: check.error || 'Invalid URL' });
    return;
  }
  try {
    const apiUrl = `https://api.microlink.io/?url=${encodeURIComponent(check.url)}&screenshot=true&meta=false`;
    const response = await fetch(apiUrl, { signal: AbortSignal.timeout(15000) });
    if (!response.ok) {
      res.status(502).json({
        error: 'Automatic preview service could not capture this website. Please upload a screenshot manually.',
      });
      return;
    }
    const payload = (await response.json()) as { data?: { screenshot?: { url?: string } } };
    const remoteUrl = payload?.data?.screenshot?.url;
    if (!remoteUrl) {
      res.status(422).json({
        error: 'No preview could be generated for this URL. Please upload a screenshot manually.',
      });
      return;
    }
    const imgResponse = await fetch(remoteUrl);
    if (!imgResponse.ok) {
      res.status(502).json({ error: 'Could not download generated preview.' });
      return;
    }
    const buffer = Buffer.from(await imgResponse.arrayBuffer());
    const filename = `projects/preview-${Date.now()}-${crypto.randomBytes(4).toString('hex')}.png`;
    const blob = await put(filename, buffer, { access: 'public', contentType: 'image/png' });
    res.json({ screenshotUrl: blob.url });
  } catch {
    res.status(502).json({
      error: 'Automatic website preview is unavailable right now. Please upload a screenshot manually.',
    });
  }
});

app.post('/api/admin/projects', requireAdmin, requireDatabase, async (req, res, next) => {
  try {
    await ensureSchema();
    const name = String(req.body?.name || '').trim();
    const description = String(req.body?.description || '').trim();
    const category = normalizeCategory(req.body?.category);
    const features = parseStringList(req.body?.features);
    const technologies = parseStringList(req.body?.technologies);
    const screenshotUrl = String(req.body?.screenshotUrl || '').trim();
    const isFeatured = Boolean(req.body?.isFeatured);
    const isActive = req.body?.isActive !== undefined ? Boolean(req.body?.isActive) : true;

    if (!name || !description) {
      res.status(400).json({ error: 'Project name and description are required.' });
      return;
    }
    const urlCheck = validateAndNormalizeUrl(String(req.body?.url || ''));
    if (!urlCheck.valid || !urlCheck.url || !urlCheck.normalizedUrl) {
      res.status(400).json({ error: urlCheck.error || 'Valid live website URL is required.' });
      return;
    }

    const sql = getSql();
    const dupUrl = (await sql`
      SELECT id, name FROM projects WHERE normalized_url = ${urlCheck.normalizedUrl} LIMIT 1
    `) as { id: number; name: string }[];
    if (dupUrl[0]) {
      res.status(409).json({
        error: `A project with this website URL already exists ("${dupUrl[0].name}").`,
      });
      return;
    }
    const dupName = (await sql`
      SELECT id FROM projects WHERE LOWER(name) = LOWER(${name}) LIMIT 1
    `) as { id: number }[];
    if (dupName[0]) {
      res.status(409).json({ error: `A project named "${name}" already exists.` });
      return;
    }

    let displayOrder = Number(req.body?.displayOrder);
    if (!Number.isFinite(displayOrder)) {
      const maxRow = (await sql`
        SELECT COALESCE(MAX(display_order), 0)::int AS max_order FROM projects
      `) as { max_order: number }[];
      displayOrder = maxRow[0].max_order + 1;
    }

    const now = new Date().toISOString();
    const inserted = (await sql`
      INSERT INTO projects (
        name, url, normalized_url, description, features, category,
        technologies, screenshot_url, is_featured, is_active, display_order, created_at, updated_at
      ) VALUES (
        ${name}, ${urlCheck.url}, ${urlCheck.normalizedUrl}, ${description},
        ${JSON.stringify(features)}, ${category}, ${JSON.stringify(technologies)},
        ${screenshotUrl}, ${isFeatured}, ${isActive}, ${Math.trunc(displayOrder)},
        ${now}, ${now}
      )
      RETURNING *
    `) as RawProjectRow[];

    res.status(201).json({ project: mapProjectRow(inserted[0]) });
  } catch (err) {
    next(err);
  }
});

app.put('/api/admin/projects/:id', requireAdmin, requireDatabase, async (req, res, next) => {
  try {
    await ensureSchema();
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid project ID.' });
      return;
    }
    const sql = getSql();
    const rows = (await sql`SELECT * FROM projects WHERE id = ${id} LIMIT 1`) as RawProjectRow[];
    const existing = rows[0];
    if (!existing) {
      res.status(404).json({ error: 'Project not found.' });
      return;
    }

    const name = String(req.body?.name ?? existing.name).trim();
    const description = String(req.body?.description ?? existing.description).trim();
    const category = normalizeCategory(req.body?.category ?? existing.category);
    const features =
      req.body?.features !== undefined ? parseStringList(req.body.features) : safeJsonArray(existing.features);
    const technologies =
      req.body?.technologies !== undefined
        ? parseStringList(req.body.technologies)
        : safeJsonArray(existing.technologies);
    const screenshotUrl =
      req.body?.screenshotUrl !== undefined
        ? String(req.body.screenshotUrl).trim()
        : existing.screenshot_url;
    const isFeatured =
      req.body?.isFeatured !== undefined ? Boolean(req.body.isFeatured) : Boolean(existing.is_featured);
    const isActive =
      req.body?.isActive !== undefined ? Boolean(req.body.isActive) : Boolean(existing.is_active);
    const displayOrder =
      req.body?.displayOrder !== undefined && Number.isFinite(Number(req.body.displayOrder))
        ? Math.trunc(Number(req.body.displayOrder))
        : Number(existing.display_order);

    if (!name || !description) {
      res.status(400).json({ error: 'Project name and description are required.' });
      return;
    }
    const urlCheck = validateAndNormalizeUrl(String(req.body?.url ?? existing.url));
    if (!urlCheck.valid || !urlCheck.url || !urlCheck.normalizedUrl) {
      res.status(400).json({ error: urlCheck.error || 'Valid live website URL is required.' });
      return;
    }

    const dupUrl = (await sql`
      SELECT id, name FROM projects WHERE normalized_url = ${urlCheck.normalizedUrl} AND id != ${id} LIMIT 1
    `) as { id: number; name: string }[];
    if (dupUrl[0]) {
      res.status(409).json({
        error: `Another project ("${dupUrl[0].name}") already uses this website URL.`,
      });
      return;
    }
    const dupName = (await sql`
      SELECT id FROM projects WHERE LOWER(name) = LOWER(${name}) AND id != ${id} LIMIT 1
    `) as { id: number }[];
    if (dupName[0]) {
      res.status(409).json({ error: `Another project named "${name}" already exists.` });
      return;
    }

    const updated = (await sql`
      UPDATE projects SET
        name = ${name}, url = ${urlCheck.url}, normalized_url = ${urlCheck.normalizedUrl},
        description = ${description}, features = ${JSON.stringify(features)},
        category = ${category}, technologies = ${JSON.stringify(technologies)},
        screenshot_url = ${screenshotUrl}, is_featured = ${isFeatured},
        is_active = ${isActive}, display_order = ${displayOrder},
        updated_at = ${new Date().toISOString()}
      WHERE id = ${id}
      RETURNING *
    `) as RawProjectRow[];

    res.json({ project: mapProjectRow(updated[0]) });
  } catch (err) {
    next(err);
  }
});

app.delete('/api/admin/projects/:id', requireAdmin, requireDatabase, async (req, res, next) => {
  try {
    await ensureSchema();
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid project ID.' });
      return;
    }
    const sql = getSql();
    const existing = (await sql`
      SELECT screenshot_url FROM projects WHERE id = ${id} LIMIT 1
    `) as { screenshot_url: string }[];
    if (!existing[0]) {
      res.status(404).json({ error: 'Project not found.' });
      return;
    }
    await sql`DELETE FROM projects WHERE id = ${id}`;
    if (hasBlob() && existing[0].screenshot_url.includes('blob.vercel-storage.com')) {
      try {
        await del(existing[0].screenshot_url);
      } catch {
        // non-fatal cleanup error
      }
    }
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// Admin: Services
app.get('/api/admin/services', requireAdmin, async (_req, res, next) => {
  try {
    if (!hasDatabase()) {
      res.json({ services: SEED_SERVICES });
      return;
    }
    await ensureSchema();
    const sql = getSql();
    const rows = (await sql`SELECT * FROM services ORDER BY display_order ASC, id ASC`) as RawServiceRow[];
    res.json({ services: rows.map(mapServiceRow) });
  } catch (err) {
    next(err);
  }
});

app.post('/api/admin/services', requireAdmin, requireDatabase, async (req, res, next) => {
  try {
    await ensureSchema();
    const title = String(req.body?.title || '').trim();
    const description = String(req.body?.description || '').trim();
    const icon = String(req.body?.icon || 'Globe').trim();
    const isActive = req.body?.isActive !== undefined ? Boolean(req.body.isActive) : true;
    if (!title || !description) {
      res.status(400).json({ error: 'Service title and description are required.' });
      return;
    }
    const sql = getSql();
    const maxRow = (await sql`
      SELECT COALESCE(MAX(display_order), 0)::int AS max_order FROM services
    `) as { max_order: number }[];
    const displayOrder = Number.isFinite(Number(req.body?.displayOrder))
      ? Math.trunc(Number(req.body.displayOrder))
      : maxRow[0].max_order + 1;
    const inserted = (await sql`
      INSERT INTO services (title, description, icon, display_order, is_active)
      VALUES (${title}, ${description}, ${icon}, ${displayOrder}, ${isActive})
      RETURNING *
    `) as RawServiceRow[];
    res.status(201).json({ service: mapServiceRow(inserted[0]) });
  } catch (err) {
    next(err);
  }
});

app.put('/api/admin/services/:id', requireAdmin, requireDatabase, async (req, res, next) => {
  try {
    await ensureSchema();
    const id = Number(req.params.id);
    const sql = getSql();
    const rows = (await sql`SELECT * FROM services WHERE id = ${id} LIMIT 1`) as RawServiceRow[];
    const existing = rows[0];
    if (!existing) {
      res.status(404).json({ error: 'Service not found.' });
      return;
    }
    const title = String(req.body?.title ?? existing.title).trim();
    const description = String(req.body?.description ?? existing.description).trim();
    const icon = String(req.body?.icon ?? existing.icon).trim();
    const displayOrder = Number.isFinite(Number(req.body?.displayOrder))
      ? Math.trunc(Number(req.body.displayOrder))
      : Number(existing.display_order);
    const isActive =
      req.body?.isActive !== undefined ? Boolean(req.body.isActive) : Boolean(existing.is_active);
    if (!title || !description) {
      res.status(400).json({ error: 'Service title and description are required.' });
      return;
    }
    const updated = (await sql`
      UPDATE services SET
        title = ${title}, description = ${description}, icon = ${icon},
        display_order = ${displayOrder}, is_active = ${isActive}
      WHERE id = ${id}
      RETURNING *
    `) as RawServiceRow[];
    res.json({ service: mapServiceRow(updated[0]) });
  } catch (err) {
    next(err);
  }
});

app.delete('/api/admin/services/:id', requireAdmin, requireDatabase, async (req, res, next) => {
  try {
    await ensureSchema();
    const sql = getSql();
    await sql`DELETE FROM services WHERE id = ${Number(req.params.id)}`;
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// Admin: Site settings
app.get('/api/admin/settings', requireAdmin, async (_req, res, next) => {
  try {
    if (!hasDatabase()) {
      res.json({ settings: SEED_SETTINGS });
      return;
    }
    await ensureSchema();
    res.json({ settings: await getSettingsFromDb() });
  } catch (err) {
    next(err);
  }
});

app.put('/api/admin/settings', requireAdmin, requireDatabase, async (req, res, next) => {
  try {
    await ensureSchema();
    const sql = getSql();
    const body = req.body || {};
    for (const key of Object.keys(SEED_SETTINGS)) {
      if (typeof body[key] === 'string') {
        await sql`
          INSERT INTO site_settings (key, value)
          VALUES (${key}, ${body[key].trim()})
          ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value
        `;
      }
    }
    res.json({ settings: await getSettingsFromDb() });
  } catch (err) {
    next(err);
  }
});

// Admin: Contact inquiries
app.get('/api/admin/contacts', requireAdmin, async (_req, res, next) => {
  try {
    if (!hasDatabase()) {
      res.json({ contacts: [] });
      return;
    }
    await ensureSchema();
    const sql = getSql();
    const rows = (await sql`SELECT * FROM contacts ORDER BY id DESC`) as RawContactRow[];
    res.json({ contacts: rows.map(mapContactRow) });
  } catch (err) {
    next(err);
  }
});

app.delete('/api/admin/contacts/:id', requireAdmin, requireDatabase, async (req, res, next) => {
  try {
    await ensureSchema();
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid inquiry ID.' });
      return;
    }
    const sql = getSql();
    await sql`DELETE FROM contacts WHERE id = ${id}`;
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error('API Error:', err);
  res.status(500).json({ error: err.message || 'Internal server error.' });
});

export default app;
