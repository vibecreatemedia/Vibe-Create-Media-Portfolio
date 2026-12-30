import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import bcrypt from 'bcryptjs';
import cors from 'cors';
import express, { type NextFunction, type Request, type Response } from 'express';
import helmet from 'helmet';
import multer from 'multer';
import { requireAdmin, signAdminToken, type AuthenticatedRequest } from './auth.ts';
import {
  db,
  getSiteSettings,
  mapContactRow,
  mapProjectRow,
  mapServiceRow,
  updateSiteSettings,
  UPLOADS_DIR,
} from './db.ts';
import { PROJECT_CATEGORIES } from './types.ts';
import { normalizeCategory, parseStringList, validateAndNormalizeUrl } from './utils.ts';

const app = express();
const PORT = Number(process.env.PORT || 3001);
const DIST_DIR = path.resolve(process.cwd(), 'dist');

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: false,
  })
);
app.use(cors());
app.use(express.json({ limit: '2mb' }));

// Serve uploaded website screenshots
app.use('/uploads', express.static(UPLOADS_DIR, { maxAge: '7d' }));

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, UPLOADS_DIR);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.png';
    const safeExt = ['.png', '.jpg', '.jpeg', '.webp'].includes(ext) ? ext : '.png';
    cb(null, `project-${Date.now()}-${crypto.randomBytes(4).toString('hex')}${safeExt}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only PNG, JPG, JPEG, and WEBP image files are allowed.'));
    }
  },
});

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'Vibe Create Media Portfolio API' });
});

// Public: Site settings & active services
app.get('/api/site', (_req, res) => {
  const settings = getSiteSettings();
  const serviceRows = db
    .prepare('SELECT * FROM services WHERE is_active = 1 ORDER BY display_order ASC, id ASC')
    .all() as unknown as Parameters<typeof mapServiceRow>[0][];
  res.json({
    settings,
    services: serviceRows.map(mapServiceRow),
  });
});

// Public: Get active projects with optional search & category filter
app.get('/api/projects', (req, res) => {
  const search = String(req.query.search || '').trim().toLowerCase();
  const category = String(req.query.category || '').trim();
  const featured = String(req.query.featured || '').trim();

  const rows = db
    .prepare('SELECT * FROM projects WHERE is_active = 1 ORDER BY display_order ASC, id DESC')
    .all() as unknown as Parameters<typeof mapProjectRow>[0][];

  let projects = rows.map(mapProjectRow);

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
});

// Public: Live statistics computed from active projects
app.get('/api/stats', (_req, res) => {
  const totalRow = db
    .prepare('SELECT COUNT(*) as count FROM projects WHERE is_active = 1')
    .get() as { count: number };
  const featuredRow = db
    .prepare('SELECT COUNT(*) as count FROM projects WHERE is_active = 1 AND is_featured = 1')
    .get() as { count: number };
  const catRows = db
    .prepare('SELECT category, COUNT(*) as count FROM projects WHERE is_active = 1 GROUP BY category')
    .all() as { category: string; count: number }[];

  const activeCategoriesCount = catRows.length;

  res.json({
    totalWebsitesDeveloped: totalRow.count,
    totalProjects: totalRow.count,
    categoriesOfProjects: activeCategoriesCount > 0 ? activeCategoriesCount : PROJECT_CATEGORIES.length,
    activeCategoriesCount,
    totalAvailableCategories: PROJECT_CATEGORIES.length,
    featuredCount: featuredRow.count,
    categoryBreakdown: catRows,
  });
});

// Public: Submit Contact Us inquiry
app.post('/api/contact', (req, res) => {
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

  const now = new Date().toISOString();
  const result = db
    .prepare(
      'INSERT INTO contacts (name, email, company, subject, message, created_at) VALUES (?, ?, ?, ?, ?, ?)'
    )
    .run(name, email, company, subject, message, now);

  res.status(201).json({
    ok: true,
    id: Number(result.lastInsertRowid),
    message: 'Thank you for reaching out to Vibe Create Media. We will get back to you shortly.',
  });
});

// Auth: Admin login
app.post('/api/auth/login', (req, res) => {
  const username = String(req.body?.username || '').trim();
  const password = String(req.body?.password || '');

  if (!username || !password) {
    res.status(400).json({ error: 'Username and password are required.' });
    return;
  }

  const admin = db
    .prepare('SELECT id, username, password_hash FROM admins WHERE username = ?')
    .get(username) as { id: number; username: string; password_hash: string } | undefined;

  if (!admin || !bcrypt.compareSync(password, admin.password_hash)) {
    res.status(401).json({ error: 'Invalid username or password.' });
    return;
  }

  const token = signAdminToken({ sub: admin.id, username: admin.username });
  res.json({
    token,
    admin: { id: admin.id, username: admin.username },
  });
});

// Auth: Verify current admin session
app.get('/api/auth/me', requireAdmin, (req: AuthenticatedRequest, res) => {
  res.json({ admin: req.admin });
});

// Auth: Change admin password
app.post('/api/auth/change-password', requireAdmin, (req: AuthenticatedRequest, res) => {
  const currentPassword = String(req.body?.currentPassword || '');
  const newPassword = String(req.body?.newPassword || '');

  if (!currentPassword || newPassword.length < 8) {
    res.status(400).json({
      error: 'Current password is required and new password must be at least 8 characters.',
    });
    return;
  }

  const admin = db
    .prepare('SELECT id, password_hash FROM admins WHERE id = ?')
    .get(req.admin!.sub) as { id: number; password_hash: string } | undefined;

  if (!admin || !bcrypt.compareSync(currentPassword, admin.password_hash)) {
    res.status(401).json({ error: 'Current password is incorrect.' });
    return;
  }

  const newHash = bcrypt.hashSync(newPassword, 12);
  db.prepare('UPDATE admins SET password_hash = ? WHERE id = ?').run(newHash, admin.id);
  res.json({ ok: true, message: 'Password updated successfully.' });
});

// Admin: Get all projects (active + inactive)
app.get('/api/admin/projects', requireAdmin, (_req, res) => {
  const rows = db
    .prepare('SELECT * FROM projects ORDER BY display_order ASC, id DESC')
    .all() as unknown as Parameters<typeof mapProjectRow>[0][];
  res.json({ projects: rows.map(mapProjectRow) });
});

// Admin: Upload project screenshot
app.post('/api/admin/upload', requireAdmin, upload.single('screenshot'), (req, res) => {
  if (!req.file) {
    res.status(400).json({ error: 'No image file uploaded.' });
    return;
  }
  res.status(201).json({
    screenshotUrl: `/uploads/${req.file.filename}`,
  });
});

// Admin: Auto-capture real website screenshot
app.post('/api/admin/fetch-preview', requireAdmin, async (req, res) => {
  const rawUrl = String(req.body?.url || '').trim();
  const check = validateAndNormalizeUrl(rawUrl);
  if (!check.valid || !check.url) {
    res.status(400).json({ error: check.error || 'Invalid URL' });
    return;
  }

  try {
    const apiUrl = `https://api.microlink.io/?url=${encodeURIComponent(check.url)}&screenshot=true&meta=false`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    const response = await fetch(apiUrl, { signal: controller.signal });
    clearTimeout(timer);

    if (!response.ok) {
      res.status(502).json({
        error: 'Automatic preview service could not capture this website. Please upload a screenshot manually.',
      });
      return;
    }

    const payload = (await response.json()) as {
      status?: string;
      data?: { screenshot?: { url?: string } };
    };
    const remoteScreenshotUrl = payload?.data?.screenshot?.url;
    if (!remoteScreenshotUrl) {
      res.status(422).json({
        error: 'No preview could be generated for this URL. Please upload a screenshot manually.',
      });
      return;
    }

    const imgResponse = await fetch(remoteScreenshotUrl);
    if (!imgResponse.ok) {
      res.status(502).json({
        error: 'Could not download generated preview. Please upload a screenshot manually.',
      });
      return;
    }

    const buffer = Buffer.from(await imgResponse.arrayBuffer());
    const filename = `preview-${Date.now()}-${crypto.randomBytes(4).toString('hex')}.png`;
    fs.writeFileSync(path.join(UPLOADS_DIR, filename), buffer);

    res.json({ screenshotUrl: `/uploads/${filename}` });
  } catch {
    res.status(502).json({
      error: 'Automatic website preview is unavailable right now. Please upload a screenshot manually.',
    });
  }
});

// Admin: Create project
app.post('/api/admin/projects', requireAdmin, (req, res) => {
  const name = String(req.body?.name || '').trim();
  const description = String(req.body?.description || '').trim();
  const category = normalizeCategory(req.body?.category);
  const features = parseStringList(req.body?.features);
  const technologies = parseStringList(req.body?.technologies);
  const screenshotUrl = String(req.body?.screenshotUrl || '').trim();
  const isFeatured = Boolean(req.body?.isFeatured);
  const isActive = req.body?.isActive !== undefined ? Boolean(req.body?.isActive) : true;

  if (!name) {
    res.status(400).json({ error: 'Project name is required.' });
    return;
  }

  if (!description) {
    res.status(400).json({ error: 'Project description is required.' });
    return;
  }

  const urlCheck = validateAndNormalizeUrl(String(req.body?.url || ''));
  if (!urlCheck.valid || !urlCheck.url || !urlCheck.normalizedUrl) {
    res.status(400).json({ error: urlCheck.error || 'Valid live website URL is required.' });
    return;
  }

  const duplicateUrl = db
    .prepare('SELECT id, name FROM projects WHERE normalized_url = ?')
    .get(urlCheck.normalizedUrl) as { id: number; name: string } | undefined;
  if (duplicateUrl) {
    res.status(409).json({
      error: `A project with this website URL already exists ("${duplicateUrl.name}").`,
    });
    return;
  }

  const duplicateName = db
    .prepare('SELECT id FROM projects WHERE LOWER(name) = LOWER(?)')
    .get(name) as { id: number } | undefined;
  if (duplicateName) {
    res.status(409).json({ error: `A project named "${name}" already exists.` });
    return;
  }

  let displayOrder = Number(req.body?.displayOrder);
  if (!Number.isFinite(displayOrder)) {
    const maxRow = db.prepare('SELECT COALESCE(MAX(display_order), 0) as maxOrder FROM projects').get() as {
      maxOrder: number;
    };
    displayOrder = maxRow.maxOrder + 1;
  }

  const now = new Date().toISOString();
  const result = db
    .prepare(
      `INSERT INTO projects (
        name, url, normalized_url, description, features, category,
        technologies, screenshot_url, is_featured, is_active, display_order, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      name,
      urlCheck.url,
      urlCheck.normalizedUrl,
      description,
      JSON.stringify(features),
      category,
      JSON.stringify(technologies),
      screenshotUrl,
      isFeatured ? 1 : 0,
      isActive ? 1 : 0,
      Math.trunc(displayOrder),
      now,
      now
    );

  const created = db
    .prepare('SELECT * FROM projects WHERE id = ?')
    .get(Number(result.lastInsertRowid)) as unknown as Parameters<typeof mapProjectRow>[0];

  res.status(201).json({ project: mapProjectRow(created) });
});

// Admin: Update project
app.put('/api/admin/projects/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'Invalid project ID.' });
    return;
  }

  const existing = db.prepare('SELECT * FROM projects WHERE id = ?').get(id) as
    | Parameters<typeof mapProjectRow>[0]
    | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Project not found.' });
    return;
  }

  const name = String(req.body?.name ?? existing.name).trim();
  const description = String(req.body?.description ?? existing.description).trim();
  const category = normalizeCategory(req.body?.category ?? existing.category);
  const features =
    req.body?.features !== undefined ? parseStringList(req.body.features) : JSON.parse(existing.features);
  const technologies =
    req.body?.technologies !== undefined
      ? parseStringList(req.body.technologies)
      : JSON.parse(existing.technologies);
  const screenshotUrl =
    req.body?.screenshotUrl !== undefined
      ? String(req.body.screenshotUrl).trim()
      : existing.screenshot_url;
  const isFeatured =
    req.body?.isFeatured !== undefined ? Boolean(req.body.isFeatured) : Boolean(existing.is_featured);
  const isActive =
    req.body?.isActive !== undefined
      ? Boolean(req.body.isActive)
      : existing.is_active === undefined
        ? true
        : Boolean(existing.is_active);
  const displayOrder =
    req.body?.displayOrder !== undefined && Number.isFinite(Number(req.body.displayOrder))
      ? Math.trunc(Number(req.body.displayOrder))
      : existing.display_order;

  if (!name || !description) {
    res.status(400).json({ error: 'Project name and description are required.' });
    return;
  }

  const rawUrl = String(req.body?.url ?? existing.url);
  const urlCheck = validateAndNormalizeUrl(rawUrl);
  if (!urlCheck.valid || !urlCheck.url || !urlCheck.normalizedUrl) {
    res.status(400).json({ error: urlCheck.error || 'Valid live website URL is required.' });
    return;
  }

  const duplicateUrl = db
    .prepare('SELECT id, name FROM projects WHERE normalized_url = ? AND id != ?')
    .get(urlCheck.normalizedUrl, id) as { id: number; name: string } | undefined;
  if (duplicateUrl) {
    res.status(409).json({
      error: `Another project ("${duplicateUrl.name}") already uses this website URL.`,
    });
    return;
  }

  const duplicateName = db
    .prepare('SELECT id FROM projects WHERE LOWER(name) = LOWER(?) AND id != ?')
    .get(name, id) as { id: number } | undefined;
  if (duplicateName) {
    res.status(409).json({ error: `Another project named "${name}" already exists.` });
    return;
  }

  const now = new Date().toISOString();
  db.prepare(
    `UPDATE projects SET
      name = ?, url = ?, normalized_url = ?, description = ?, features = ?,
      category = ?, technologies = ?, screenshot_url = ?, is_featured = ?,
      is_active = ?, display_order = ?, updated_at = ?
     WHERE id = ?`
  ).run(
    name,
    urlCheck.url,
    urlCheck.normalizedUrl,
    description,
    JSON.stringify(features),
    category,
    JSON.stringify(technologies),
    screenshotUrl,
    isFeatured ? 1 : 0,
    isActive ? 1 : 0,
    displayOrder,
    now,
    id
  );

  const updated = db.prepare('SELECT * FROM projects WHERE id = ?').get(id) as unknown as Parameters<
    typeof mapProjectRow
  >[0];
  res.json({ project: mapProjectRow(updated) });
});

// Admin: Delete project
app.delete('/api/admin/projects/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'Invalid project ID.' });
    return;
  }

  const existing = db.prepare('SELECT screenshot_url FROM projects WHERE id = ?').get(id) as
    | { screenshot_url: string }
    | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Project not found.' });
    return;
  }

  db.prepare('DELETE FROM projects WHERE id = ?').run(id);

  if (existing.screenshot_url.startsWith('/uploads/')) {
    const filename = path.basename(existing.screenshot_url);
    const otherRef = db
      .prepare('SELECT id FROM projects WHERE screenshot_url = ?')
      .get(existing.screenshot_url);
    if (!otherRef) {
      const filePath = path.join(UPLOADS_DIR, filename);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    }
  }

  res.json({ ok: true });
});

// Admin: Manage Services
app.get('/api/admin/services', requireAdmin, (_req, res) => {
  const rows = db
    .prepare('SELECT * FROM services ORDER BY display_order ASC, id ASC')
    .all() as unknown as Parameters<typeof mapServiceRow>[0][];
  res.json({ services: rows.map(mapServiceRow) });
});

app.post('/api/admin/services', requireAdmin, (req, res) => {
  const title = String(req.body?.title || '').trim();
  const description = String(req.body?.description || '').trim();
  const icon = String(req.body?.icon || 'Globe').trim();
  const isActive = req.body?.isActive !== undefined ? Boolean(req.body.isActive) : true;
  if (!title || !description) {
    res.status(400).json({ error: 'Service title and description are required.' });
    return;
  }
  const maxRow = db
    .prepare('SELECT COALESCE(MAX(display_order), 0) as maxOrder FROM services')
    .get() as { maxOrder: number };
  const displayOrder = Number.isFinite(Number(req.body?.displayOrder))
    ? Math.trunc(Number(req.body.displayOrder))
    : maxRow.maxOrder + 1;

  const result = db
    .prepare(
      'INSERT INTO services (title, description, icon, display_order, is_active) VALUES (?, ?, ?, ?, ?)'
    )
    .run(title, description, icon, displayOrder, isActive ? 1 : 0);

  const created = db
    .prepare('SELECT * FROM services WHERE id = ?')
    .get(Number(result.lastInsertRowid)) as unknown as Parameters<typeof mapServiceRow>[0];
  res.status(201).json({ service: mapServiceRow(created) });
});

app.put('/api/admin/services/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM services WHERE id = ?').get(id) as
    | Parameters<typeof mapServiceRow>[0]
    | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Service not found.' });
    return;
  }

  const title = String(req.body?.title ?? existing.title).trim();
  const description = String(req.body?.description ?? existing.description).trim();
  const icon = String(req.body?.icon ?? existing.icon).trim();
  const displayOrder = Number.isFinite(Number(req.body?.displayOrder))
    ? Math.trunc(Number(req.body.displayOrder))
    : existing.display_order;
  const isActive =
    req.body?.isActive !== undefined ? Boolean(req.body.isActive) : Boolean(existing.is_active);

  if (!title || !description) {
    res.status(400).json({ error: 'Service title and description are required.' });
    return;
  }

  db.prepare(
    'UPDATE services SET title = ?, description = ?, icon = ?, display_order = ?, is_active = ? WHERE id = ?'
  ).run(title, description, icon, displayOrder, isActive ? 1 : 0, id);

  const updated = db.prepare('SELECT * FROM services WHERE id = ?').get(id) as unknown as Parameters<
    typeof mapServiceRow
  >[0];
  res.json({ service: mapServiceRow(updated) });
});

app.delete('/api/admin/services/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  db.prepare('DELETE FROM services WHERE id = ?').run(id);
  res.json({ ok: true });
});

// Admin: Manage Site Settings (Homepage & Contact Info)
app.get('/api/admin/settings', requireAdmin, (_req, res) => {
  res.json({ settings: getSiteSettings() });
});

app.put('/api/admin/settings', requireAdmin, (req, res) => {
  const updated = updateSiteSettings(req.body || {});
  res.json({ settings: updated });
});

// Admin: List contact inquiries
app.get('/api/admin/contacts', requireAdmin, (_req, res) => {
  const rows = db.prepare('SELECT * FROM contacts ORDER BY id DESC').all() as unknown as Parameters<
    typeof mapContactRow
  >[0][];
  res.json({ contacts: rows.map(mapContactRow) });
});

// Admin: Delete contact inquiry
app.delete('/api/admin/contacts/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'Invalid inquiry ID.' });
    return;
  }
  db.prepare('DELETE FROM contacts WHERE id = ?').run(id);
  res.json({ ok: true });
});

// Multer & API error handler
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  res.status(400).json({ error: err.message || 'Request error' });
});

// Production static frontend serving
if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR));
  app.get('/{*splat}', (req, res, next) => {
    if (req.path.startsWith('/api/') || req.path.startsWith('/uploads/')) {
      next();
      return;
    }
    res.sendFile(path.join(DIST_DIR, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`Vibe Create Media server running at http://localhost:${PORT}`);
});
