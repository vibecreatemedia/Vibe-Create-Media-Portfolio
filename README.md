# Vibe Create Media — Company Website Portfolio & Project Showcase

A production-ready, full-stack Company Website Portfolio & Project Showcase system for **Vibe Create Media**, featuring a responsive corporate frontend, live database-driven statistics, category & search filtering, project detail modals, contact inquiries, and a secure Admin Dashboard.

## Features

- **Public Portfolio (`/`)**:
  - Hero section with Vibe Create Media branding, headline, and CTA
  - Live Statistics (`Total Websites Developed`, `Total Projects`, `Categories of Projects`)
  - Featured Projects section
  - Filterable & searchable Projects grid across 8 categories
  - Detailed Project Modal (full preview, description, main features, technologies, live URL)
  - Direct **View Website** buttons opening live URLs in a new tab
  - About Company & Contact Us sections + corporate footer
- **Secure Admin Dashboard (`/admin`)**:
  - JWT + bcryptjs authentication
  - Add, edit, and delete website projects
  - Live URL validation & duplicate URL/name prevention
  - Manual screenshot upload (`PNG`, `JPG`, `WEBP` up to 5 MB) + Auto-Capture Preview from live URL
  - Reorder project display order (Up/Down or numeric order)
  - Mark/unmark projects as Featured
  - View & manage Contact Us inquiries
  - Change Admin password

## Quick Start

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure environment (optional for local dev)**:
   Copy `.env.example` to `.env` and set your own `ADMIN_USERNAME`, `ADMIN_PASSWORD`, and `JWT_SECRET`.
   Default credentials if `.env` is not set:
   - Username: `admin`
   - Password: `VibeCreate@2026`

3. **Run in development**:
   ```bash
   npm run dev
   ```
   - Frontend: `http://localhost:5173`
   - Backend API: `http://localhost:3001`

4. **Build & run in production**:
   ```bash
   npm run build
   npm start
   ```
   The Express server serves both the API (`/api/*`) and the built frontend (`dist/`) on port `3001` (or `PORT` from `.env`).
