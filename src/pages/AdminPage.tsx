import {
  ArrowLeft,
  Briefcase,
  Camera,
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  Globe,
  KeyRound,
  LogOut,
  Mail,
  Pencil,
  Plus,
  Save,
  Search,
  Settings,
  ShieldCheck,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { BrandLogo } from '../components/BrandLogo';
import {
  adminLogin,
  autoCapturePreview,
  changeAdminPassword,
  clearStoredToken,
  createProject,
  createService,
  deleteContact,
  deleteProject,
  deleteService,
  fetchAdminMe,
  fetchAdminProjects,
  fetchAdminServices,
  fetchAdminSettings,
  fetchContacts,
  getStoredToken,
  setStoredToken,
  updateAdminSettings,
  updateProject,
  updateService,
  uploadScreenshot,
} from '../lib/api';
import {
  PROJECT_CATEGORIES,
  type ContactInquiry,
  type Project,
  type ServiceItem,
  type SiteSettings,
} from '../types';

interface AdminPageProps {
  onNavigateHome: () => void;
}

interface ProjectFormState {
  name: string;
  url: string;
  description: string;
  featuresText: string;
  category: string;
  technologiesText: string;
  screenshotUrl: string;
  isFeatured: boolean;
  isActive: boolean;
  displayOrder: number;
}

const EMPTY_FORM: ProjectFormState = {
  name: '',
  url: '',
  description: '',
  featuresText: '',
  category: PROJECT_CATEGORIES[0],
  technologiesText: '',
  screenshotUrl: '',
  isFeatured: false,
  isActive: true,
  displayOrder: 1,
};

const SERVICE_ICONS = [
  'Code2',
  'ShoppingBag',
  'TrendingUp',
  'Share2',
  'Search',
  'Palette',
  'Sparkles',
  'Globe',
];

export function AdminPage({ onNavigateHome }: AdminPageProps) {
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [adminUser, setAdminUser] = useState<string | null>(null);

  // Login state
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  // Dashboard state
  const [activeTab, setActiveTab] = useState<'projects' | 'services' | 'settings' | 'inquiries'>(
    'projects'
  );
  const [projects, setProjects] = useState<Project[]>([]);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [contacts, setContacts] = useState<ContactInquiry[]>([]);
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Project Modal state
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<ProjectFormState>(EMPTY_FORM);
  const [uploading, setUploading] = useState(false);
  const [capturing, setCapturing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Service Modal state
  const [svcOpen, setSvcOpen] = useState(false);
  const [editingSvcId, setEditingSvcId] = useState<number | null>(null);
  const [svcForm, setSvcForm] = useState({
    title: '',
    description: '',
    icon: 'Code2',
    displayOrder: 1,
    isActive: true,
  });
  const [svcSaving, setSvcSaving] = useState(false);

  // Settings save state
  const [settingsSaving, setSettingsSaving] = useState(false);

  // Password modal state
  const [pwOpen, setPwOpen] = useState(false);
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [pwError, setPwError] = useState<string | null>(null);
  const [pwSaving, setPwSaving] = useState(false);

  function showToast(type: 'success' | 'error', text: string) {
    setToast({ type, text });
    setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 4500);
  }

  async function loadDashboardData() {
    const [projRes, svcRes, setRes, contactRes] = await Promise.all([
      fetchAdminProjects(),
      fetchAdminServices(),
      fetchAdminSettings(),
      fetchContacts(),
    ]);
    setProjects(projRes.projects);
    setServices(svcRes.services);
    setSettings(setRes.settings);
    setContacts(contactRes.contacts);
  }

  useEffect(() => {
    async function verify() {
      const token = getStoredToken();
      if (!token) {
        setCheckingAuth(false);
        return;
      }
      try {
        const res = await fetchAdminMe();
        setAdminUser(res.admin.username);
        await loadDashboardData();
      } catch {
        clearStoredToken();
        setAdminUser(null);
      } finally {
        setCheckingAuth(false);
      }
    }
    verify();
  }, []);

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    setLoginError(null);
    setLoggingIn(true);
    try {
      const res = await adminLogin(username, password);
      setStoredToken(res.token);
      setAdminUser(res.admin.username);
      setPassword('');
      await loadDashboardData();
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'Login failed.');
    } finally {
      setLoggingIn(false);
    }
  }

  function handleLogout() {
    clearStoredToken();
    setAdminUser(null);
    setProjects([]);
    setServices([]);
    setContacts([]);
  }

  function openAddModal() {
    const nextOrder =
      projects.length > 0 ? Math.max(...projects.map((p) => p.displayOrder)) + 1 : 1;
    setEditingId(null);
    setForm({ ...EMPTY_FORM, displayOrder: nextOrder });
    setFormError(null);
    setFormOpen(true);
  }

  function openEditModal(project: Project) {
    setEditingId(project.id);
    setForm({
      name: project.name,
      url: project.url,
      description: project.description,
      featuresText: project.features.join('\n'),
      category: project.category,
      technologiesText: project.technologies.join(', '),
      screenshotUrl: project.screenshotUrl,
      isFeatured: project.isFeatured,
      isActive: project.isActive,
      displayOrder: project.displayOrder,
    });
    setFormError(null);
    setFormOpen(true);
  }

  async function handleFileUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setFormError(null);
    setUploading(true);
    try {
      const res = await uploadScreenshot(file);
      setForm((prev) => ({ ...prev, screenshotUrl: res.screenshotUrl }));
      showToast('success', 'Screenshot uploaded.');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Screenshot upload failed.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  }

  async function handleAutoCapture() {
    if (!form.url.trim()) {
      setFormError('Enter the live website URL first to auto-capture a preview.');
      return;
    }
    setFormError(null);
    setCapturing(true);
    try {
      const res = await autoCapturePreview(form.url.trim());
      setForm((prev) => ({ ...prev, screenshotUrl: res.screenshotUrl }));
      showToast('success', 'Website preview captured.');
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Auto-capture failed. Please upload manually.'
      );
    } finally {
      setCapturing(false);
    }
  }

  async function handleSaveProject(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    setSaving(true);

    const payload = {
      name: form.name.trim(),
      url: form.url.trim(),
      description: form.description.trim(),
      features: form.featuresText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      category: form.category,
      technologies: form.technologiesText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      screenshotUrl: form.screenshotUrl.trim(),
      isFeatured: form.isFeatured,
      isActive: form.isActive,
      displayOrder: Number(form.displayOrder) || 1,
    };

    try {
      if (editingId !== null) {
        await updateProject(editingId, payload);
        showToast('success', 'Project updated successfully.');
      } else {
        await createProject(payload);
        showToast('success', 'New project added to the portfolio.');
      }
      setFormOpen(false);
      await loadDashboardData();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to save project.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteProject(project: Project) {
    if (!window.confirm(`Delete "${project.name}" from the portfolio?`)) return;
    try {
      await deleteProject(project.id);
      showToast('success', `Deleted "${project.name}".`);
      await loadDashboardData();
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Delete failed.');
    }
  }

  async function handleToggleFeatured(project: Project) {
    try {
      await updateProject(project.id, { isFeatured: !project.isFeatured });
      await loadDashboardData();
      showToast(
        'success',
        !project.isFeatured
          ? `"${project.name}" marked as Featured.`
          : `"${project.name}" removed from Featured.`
      );
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Update failed.');
    }
  }

  async function handleToggleActive(project: Project) {
    try {
      await updateProject(project.id, { isActive: !project.isActive });
      await loadDashboardData();
      showToast(
        'success',
        !project.isActive
          ? `"${project.name}" activated on public portfolio.`
          : `"${project.name}" deactivated (hidden from public portfolio).`
      );
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Update failed.');
    }
  }

  // Service handlers
  function openAddService() {
    setEditingSvcId(null);
    setSvcForm({
      title: '',
      description: '',
      icon: 'Code2',
      displayOrder: services.length + 1,
      isActive: true,
    });
    setSvcOpen(true);
  }

  function openEditService(svc: ServiceItem) {
    setEditingSvcId(svc.id);
    setSvcForm({
      title: svc.title,
      description: svc.description,
      icon: svc.icon,
      displayOrder: svc.displayOrder,
      isActive: svc.isActive,
    });
    setSvcOpen(true);
  }

  async function handleSaveService(e: FormEvent) {
    e.preventDefault();
    setSvcSaving(true);
    try {
      if (editingSvcId !== null) {
        await updateService(editingSvcId, svcForm);
        showToast('success', 'Service updated.');
      } else {
        await createService(svcForm);
        showToast('success', 'New service added.');
      }
      setSvcOpen(false);
      await loadDashboardData();
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to save service.');
    } finally {
      setSvcSaving(false);
    }
  }

  async function handleDeleteService(svc: ServiceItem) {
    if (!window.confirm(`Delete service "${svc.title}"?`)) return;
    try {
      await deleteService(svc.id);
      showToast('success', 'Service deleted.');
      await loadDashboardData();
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Delete failed.');
    }
  }

  async function handleSaveSettings(e: FormEvent) {
    e.preventDefault();
    if (!settings) return;
    setSettingsSaving(true);
    try {
      const res = await updateAdminSettings(settings);
      setSettings(res.settings);
      showToast('success', 'Homepage & Contact settings saved.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to save settings.');
    } finally {
      setSettingsSaving(false);
    }
  }

  async function handleDeleteInquiry(id: number) {
    if (!window.confirm('Delete this inquiry?')) return;
    try {
      await deleteContact(id);
      setContacts((prev) => prev.filter((c) => c.id !== id));
      showToast('success', 'Inquiry deleted.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Delete failed.');
    }
  }

  async function handleChangePassword(e: FormEvent) {
    e.preventDefault();
    setPwError(null);
    setPwSaving(true);
    try {
      await changeAdminPassword(currentPw, newPw);
      setPwOpen(false);
      setCurrentPw('');
      setNewPw('');
      showToast('success', 'Admin password updated.');
    } catch (err) {
      setPwError(err instanceof Error ? err.message : 'Failed to update password.');
    } finally {
      setPwSaving(false);
    }
  }

  const visibleProjects = projects.filter((p) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      p.name.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q) ||
      p.url.toLowerCase().includes(q)
    );
  });

  if (checkingAuth) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#4F1919] text-[#FAF8F3]">
        <div className="text-center">
          <div className="mx-auto h-9 w-9 animate-spin rounded-full border-2 border-[#D4A62A] border-t-transparent" />
          <p className="mt-3 text-sm text-[#E9D9BD]">Verifying admin session...</p>
        </div>
      </div>
    );
  }

  if (!adminUser) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#4F1919] px-4 py-12 text-[#FAF8F3]">
        <div className="w-full max-w-md rounded-2xl border border-[#E9D9BD]/25 bg-[#3B1212] p-8 shadow-2xl">
          <div className="flex items-center justify-between">
            <BrandLogo dark size="sm" />
            <button
              type="button"
              onClick={onNavigateHome}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#E9D9BD] hover:text-[#FAF8F3]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Portfolio
            </button>
          </div>

          <div className="mt-7">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#D4A62A]/20 px-3 py-1 text-xs font-semibold text-[#D4A62A]">
              <ShieldCheck className="h-3.5 w-3.5" />
              Secure Admin Portal
            </div>
            <h1 className="font-display mt-3 text-2xl font-bold text-[#FAF8F3]">
              Sign in to Manage Agency Site
            </h1>
            <p className="mt-1.5 text-sm text-[#E9D9BD]/85">
              Manage websites, services, homepage copy, and contact details.
            </p>
          </div>

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label htmlFor="admin-username" className="block text-xs font-semibold text-[#E9D9BD] uppercase">
                Username
              </label>
              <input
                id="admin-username"
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="admin"
                className="mt-1.5 w-full rounded-xl border border-[#E9D9BD]/25 bg-[#4F1919] px-4 py-2.5 text-sm text-[#FAF8F3] outline-none transition focus:border-[#D4A62A]"
              />
            </div>

            <div>
              <label htmlFor="admin-password" className="block text-xs font-semibold text-[#E9D9BD] uppercase">
                Password
              </label>
              <input
                id="admin-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="mt-1.5 w-full rounded-xl border border-[#E9D9BD]/25 bg-[#4F1919] px-4 py-2.5 text-sm text-[#FAF8F3] outline-none transition focus:border-[#D4A62A]"
              />
            </div>

            {loginError && (
              <div className="rounded-xl border border-rose-400/40 bg-rose-950/60 px-4 py-2.5 text-xs font-medium text-rose-200">
                {loginError}
              </div>
            )}

            <button
              type="submit"
              disabled={loggingIn}
              className="w-full rounded-xl bg-[#D4A62A] px-5 py-3 text-sm font-bold text-[#211C1C] shadow-lg transition hover:bg-[#e0b43b] disabled:opacity-60"
            >
              {loggingIn ? 'Signing In...' : 'Sign In'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF8F3] text-[#211C1C]">
      {/* Admin Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#E9D9BD] bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-4">
            <BrandLogo size="sm" />
            <span className="hidden rounded-full bg-[#E9D9BD] px-3 py-1 text-xs font-bold text-[#4F1919] sm:inline-block">
              Admin Dashboard
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onNavigateHome}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E9D9BD] bg-[#FAF8F3] px-3 py-2 text-xs font-semibold text-[#4F1919] hover:bg-[#E9D9BD]/50"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              View Portfolio
            </button>
            <button
              type="button"
              onClick={() => {
                setPwError(null);
                setPwOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E9D9BD] bg-[#FAF8F3] px-3 py-2 text-xs font-semibold text-[#4F1919] hover:bg-[#E9D9BD]/50"
            >
              <KeyRound className="h-3.5 w-3.5" />
              Password
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#4F1919] px-3 py-2 text-xs font-semibold text-[#FAF8F3] hover:bg-[#3B1212]"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {toast && (
          <div
            className={`mb-6 flex items-center justify-between rounded-xl border px-4 py-3 text-sm font-medium shadow-xs ${
              toast.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-rose-200 bg-rose-50 text-rose-800'
            }`}
          >
            <span className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4" />
              {toast.text}
            </span>
            <button type="button" onClick={() => setToast(null)} className="p-1 opacity-70 hover:opacity-100">
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Quick Stats */}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div className="rounded-2xl border border-[#E9D9BD] bg-white p-5">
            <p className="text-xs font-semibold text-[#211C1C]/60 uppercase">Active Websites</p>
            <p className="font-display mt-1 text-3xl font-extrabold text-[#4F1919]">
              {projects.filter((p) => p.isActive).length}
            </p>
          </div>
          <div className="rounded-2xl border border-[#E9D9BD] bg-white p-5">
            <p className="text-xs font-semibold text-[#211C1C]/60 uppercase">Featured</p>
            <p className="font-display mt-1 text-3xl font-extrabold text-[#D4A62A]">
              {projects.filter((p) => p.isFeatured).length}
            </p>
          </div>
          <div className="rounded-2xl border border-[#E9D9BD] bg-white p-5">
            <p className="text-xs font-semibold text-[#211C1C]/60 uppercase">Services</p>
            <p className="font-display mt-1 text-3xl font-extrabold text-[#4F1919]">
              {services.length}
            </p>
          </div>
          <div className="rounded-2xl border border-[#E9D9BD] bg-white p-5">
            <p className="text-xs font-semibold text-[#211C1C]/60 uppercase">Inquiries</p>
            <p className="font-display mt-1 text-3xl font-extrabold text-[#4F1919]">
              {contacts.length}
            </p>
          </div>
        </div>

        {/* Navigation Tabs + Action */}
        <div className="mt-8 flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="inline-flex flex-wrap gap-1 rounded-xl border border-[#E9D9BD] bg-white p-1">
            <button
              type="button"
              onClick={() => setActiveTab('projects')}
              className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
                activeTab === 'projects'
                  ? 'bg-[#4F1919] text-[#FAF8F3]'
                  : 'text-[#211C1C]/75 hover:text-[#4F1919]'
              }`}
            >
              Projects ({projects.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('services')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold transition ${
                activeTab === 'services'
                  ? 'bg-[#4F1919] text-[#FAF8F3]'
                  : 'text-[#211C1C]/75 hover:text-[#4F1919]'
              }`}
            >
              <Briefcase className="h-4 w-4" />
              Services ({services.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('settings')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold transition ${
                activeTab === 'settings'
                  ? 'bg-[#4F1919] text-[#FAF8F3]'
                  : 'text-[#211C1C]/75 hover:text-[#4F1919]'
              }`}
            >
              <Settings className="h-4 w-4" />
              Homepage &amp; Contact
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('inquiries')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold transition ${
                activeTab === 'inquiries'
                  ? 'bg-[#4F1919] text-[#FAF8F3]'
                  : 'text-[#211C1C]/75 hover:text-[#4F1919]'
              }`}
            >
              <Mail className="h-4 w-4" />
              Inquiries ({contacts.length})
            </button>
          </div>

          {activeTab === 'projects' && (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#4F1919]/50" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Filter projects..."
                  className="w-full rounded-xl border border-[#E9D9BD] bg-white py-2 pr-3 pl-9 text-sm outline-none focus:border-[#4F1919] sm:w-60"
                />
              </div>
              <button
                type="button"
                onClick={openAddModal}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#4F1919] px-4 py-2.5 text-sm font-bold text-[#FAF8F3] shadow-sm transition hover:bg-[#3B1212]"
              >
                <Plus className="h-4 w-4 text-[#D4A62A]" />
                Add Website Project
              </button>
            </div>
          )}

          {activeTab === 'services' && (
            <button
              type="button"
              onClick={openAddService}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#4F1919] px-4 py-2.5 text-sm font-bold text-[#FAF8F3] shadow-sm transition hover:bg-[#3B1212]"
            >
              <Plus className="h-4 w-4 text-[#D4A62A]" />
              Add Service
            </button>
          )}
        </div>

        {/* Tab 1: Projects */}
        {activeTab === 'projects' && (
          <div className="mt-6 overflow-hidden rounded-2xl border border-[#E9D9BD] bg-white shadow-xs">
            {visibleProjects.length === 0 ? (
              <div className="p-12 text-center">
                <Globe className="mx-auto h-10 w-10 text-[#4F1919]/30" />
                <h3 className="font-display mt-3 text-lg font-bold text-[#4F1919]">
                  {projects.length === 0 ? 'No projects added yet' : 'No matching projects'}
                </h3>
                <p className="mt-1 text-sm text-[#211C1C]/65">
                  Click &ldquo;Add Website Project&rdquo; to publish your first live website.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[#E9D9BD]/60">
                {visibleProjects.map((project, idx) => (
                  <div
                    key={project.id}
                    className={`flex flex-col justify-between gap-4 p-5 transition hover:bg-[#FAF8F3] md:flex-row md:items-center ${
                      !project.isActive ? 'opacity-65' : ''
                    }`}
                  >
                    <div className="flex min-w-0 flex-1 items-start gap-4">
                      <div className="h-20 w-32 shrink-0 overflow-hidden rounded-xl border border-[#E9D9BD] bg-[#FAF8F3]">
                        {project.screenshotUrl ? (
                          <img
                            src={project.screenshotUrl}
                            alt={project.name}
                            className="h-full w-full object-cover object-top"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center bg-[#4F1919] text-[#D4A62A]">
                            <Globe className="h-6 w-6" />
                          </div>
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded bg-[#E9D9BD]/70 px-2 py-0.5 font-mono text-xs font-bold text-[#4F1919]">
                            #{idx + 1}
                          </span>
                          <h3 className="font-display text-base font-bold text-[#211C1C]">
                            {project.name}
                          </h3>
                          <span className="rounded-full bg-[#FAF8F3] px-2.5 py-0.5 text-xs font-semibold text-[#4F1919] ring-1 ring-[#E9D9BD]">
                            {project.category}
                          </span>
                          {project.isFeatured && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#4F1919] px-2 py-0.5 text-xs font-semibold text-[#D4A62A]">
                              <Star className="h-3 w-3 fill-[#D4A62A]" />
                              Featured
                            </span>
                          )}
                          <span
                            className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                              project.isActive
                                ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                                : 'bg-slate-100 text-slate-600 ring-1 ring-slate-200'
                            }`}
                          >
                            {project.isActive ? 'Active' : 'Inactive'}
                          </span>
                        </div>
                        <a
                          href={project.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-1 inline-flex items-center gap-1 font-mono text-xs text-[#4F1919] hover:underline"
                        >
                          {project.url}
                          <ExternalLink className="h-3 w-3" />
                        </a>
                        <p className="mt-1 line-clamp-1 text-sm text-[#211C1C]/70">
                          {project.description}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-nowrap items-center gap-2 self-end md:self-center">
                      <button
                        type="button"
                        onClick={() => handleToggleActive(project)}
                        title={project.isActive ? 'Deactivate project' : 'Activate project'}
                        className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-2 text-xs font-semibold transition ${
                          project.isActive
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                            : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        {project.isActive ? (
                          <Eye className="h-3.5 w-3.5" />
                        ) : (
                          <EyeOff className="h-3.5 w-3.5" />
                        )}
                        {project.isActive ? 'Active' : 'Inactive'}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleToggleFeatured(project)}
                        title={project.isFeatured ? 'Unmark Featured' : 'Mark as Featured'}
                        className={`rounded-lg border p-2 transition ${
                          project.isFeatured
                            ? 'border-[#D4A62A] bg-[#D4A62A]/15 text-[#4F1919]'
                            : 'border-[#E9D9BD] text-[#211C1C]/50 hover:bg-[#FAF8F3]'
                        }`}
                      >
                        <Star
                          className={`h-4 w-4 ${project.isFeatured ? 'fill-[#D4A62A] text-[#D4A62A]' : ''}`}
                        />
                      </button>

                      <button
                        type="button"
                        onClick={() => openEditModal(project)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#E9D9BD] px-3 py-2 text-xs font-semibold text-[#4F1919] hover:bg-[#E9D9BD]/40"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeleteProject(project)}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Services */}
        {activeTab === 'services' && (
          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
            {services.map((svc) => (
              <div
                key={svc.id}
                className="flex flex-col justify-between rounded-2xl border border-[#E9D9BD] bg-white p-5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-lg font-bold text-[#4F1919]">{svc.title}</h3>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        svc.isActive
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {svc.isActive ? 'Active' : 'Hidden'}
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-[#211C1C]/75">{svc.description}</p>
                </div>
                <div className="mt-4 flex items-center justify-end gap-2 border-t border-[#E9D9BD]/60 pt-3">
                  <button
                    type="button"
                    onClick={() => openEditService(svc)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#E9D9BD] px-3 py-1.5 text-xs font-semibold text-[#4F1919] hover:bg-[#FAF8F3]"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteService(svc)}
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Tab 3: Homepage & Contact Settings */}
        {activeTab === 'settings' && settings && (
          <form
            onSubmit={handleSaveSettings}
            className="mt-6 space-y-6 rounded-2xl border border-[#E9D9BD] bg-white p-6 sm:p-8"
          >
            <div>
              <h2 className="font-display text-lg font-bold text-[#4F1919]">
                Homepage Hero &amp; About Content
              </h2>
              <div className="mt-4 grid grid-cols-1 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-[#211C1C]">
                    Hero Heading
                  </label>
                  <input
                    type="text"
                    value={settings.hero_heading}
                    onChange={(e) => setSettings({ ...settings, hero_heading: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-[#E9D9BD] px-3.5 py-2.5 text-sm outline-none focus:border-[#4F1919]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[#211C1C]">
                    Hero Supporting Text
                  </label>
                  <textarea
                    rows={2}
                    value={settings.hero_subheading}
                    onChange={(e) =>
                      setSettings({ ...settings, hero_subheading: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-[#E9D9BD] px-3.5 py-2.5 text-sm outline-none focus:border-[#4F1919]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[#211C1C]">
                    About Heading
                  </label>
                  <input
                    type="text"
                    value={settings.about_heading}
                    onChange={(e) => setSettings({ ...settings, about_heading: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-[#E9D9BD] px-3.5 py-2.5 text-sm outline-none focus:border-[#4F1919]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[#211C1C]">
                    About Subheadline
                  </label>
                  <input
                    type="text"
                    value={settings.about_subheading}
                    onChange={(e) =>
                      setSettings({ ...settings, about_subheading: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-[#E9D9BD] px-3.5 py-2.5 text-sm outline-none focus:border-[#4F1919]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[#211C1C]">
                    About Body Copy
                  </label>
                  <textarea
                    rows={4}
                    value={settings.about_body}
                    onChange={(e) => setSettings({ ...settings, about_body: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-[#E9D9BD] px-3.5 py-2.5 text-sm outline-none focus:border-[#4F1919]"
                  />
                </div>
              </div>
            </div>

            <div className="border-t border-[#E9D9BD] pt-6">
              <h2 className="font-display text-lg font-bold text-[#4F1919]">
                Contact Information &amp; Social Links
              </h2>
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-semibold text-[#211C1C]">
                    Company Name
                  </label>
                  <input
                    type="text"
                    value={settings.contact_company}
                    onChange={(e) =>
                      setSettings({ ...settings, contact_company: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-[#E9D9BD] px-3.5 py-2.5 text-sm outline-none focus:border-[#4F1919]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[#211C1C]">
                    Contact Number
                  </label>
                  <input
                    type="text"
                    value={settings.contact_phone}
                    onChange={(e) => setSettings({ ...settings, contact_phone: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-[#E9D9BD] px-3.5 py-2.5 text-sm outline-none focus:border-[#4F1919]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[#211C1C]">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={settings.contact_email}
                    onChange={(e) => setSettings({ ...settings, contact_email: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-[#E9D9BD] px-3.5 py-2.5 text-sm outline-none focus:border-[#4F1919]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[#211C1C]">
                    WhatsApp Link (e.g. https://wa.me/91...)
                  </label>
                  <input
                    type="url"
                    value={settings.contact_whatsapp}
                    onChange={(e) =>
                      setSettings({ ...settings, contact_whatsapp: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-[#E9D9BD] px-3.5 py-2.5 text-sm outline-none focus:border-[#4F1919]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[#211C1C]">
                    Address
                  </label>
                  <input
                    type="text"
                    value={settings.contact_address}
                    onChange={(e) =>
                      setSettings({ ...settings, contact_address: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-[#E9D9BD] px-3.5 py-2.5 text-sm outline-none focus:border-[#4F1919]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[#211C1C]">
                    Instagram URL
                  </label>
                  <input
                    type="url"
                    value={settings.social_instagram}
                    onChange={(e) =>
                      setSettings({ ...settings, social_instagram: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-[#E9D9BD] px-3.5 py-2.5 text-sm outline-none focus:border-[#4F1919]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[#211C1C]">
                    LinkedIn URL
                  </label>
                  <input
                    type="url"
                    value={settings.social_linkedin}
                    onChange={(e) =>
                      setSettings({ ...settings, social_linkedin: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-[#E9D9BD] px-3.5 py-2.5 text-sm outline-none focus:border-[#4F1919]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[#211C1C]">
                    Facebook URL
                  </label>
                  <input
                    type="url"
                    value={settings.social_facebook}
                    onChange={(e) =>
                      setSettings({ ...settings, social_facebook: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-[#E9D9BD] px-3.5 py-2.5 text-sm outline-none focus:border-[#4F1919]"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={settingsSaving}
                className="inline-flex items-center gap-2 rounded-xl bg-[#4F1919] px-6 py-3 text-sm font-bold text-[#FAF8F3] hover:bg-[#3B1212] disabled:opacity-60"
              >
                <Save className="h-4 w-4 text-[#D4A62A]" />
                {settingsSaving ? 'Saving...' : 'Save Site Settings'}
              </button>
            </div>
          </form>
        )}

        {/* Tab 4: Inquiries */}
        {activeTab === 'inquiries' && (
          <div className="mt-6 space-y-4">
            {contacts.length === 0 ? (
              <div className="rounded-2xl border border-[#E9D9BD] bg-white p-12 text-center">
                <Mail className="mx-auto h-10 w-10 text-[#4F1919]/30" />
                <p className="mt-3 text-sm font-medium text-[#211C1C]/65">
                  No contact inquiries received yet.
                </p>
              </div>
            ) : (
              contacts.map((c) => (
                <div
                  key={c.id}
                  className="flex flex-col justify-between gap-4 rounded-2xl border border-[#E9D9BD] bg-white p-6 sm:flex-row sm:items-start"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-base font-bold text-[#4F1919]">{c.name}</h3>
                      <span className="text-xs text-[#211C1C]/65">({c.email})</span>
                      {c.company && (
                        <span className="rounded-full bg-[#E9D9BD]/60 px-2.5 py-0.5 text-xs font-medium text-[#4F1919]">
                          {c.company}
                        </span>
                      )}
                    </div>
                    {c.subject && (
                      <p className="mt-1 text-xs font-semibold text-[#4F1919]">
                        Service: {c.subject}
                      </p>
                    )}
                    <p className="mt-2 whitespace-pre-line text-sm text-[#211C1C]">{c.message}</p>
                    <p className="mt-2 text-xs text-[#211C1C]/50">
                      Received {new Date(c.createdAt).toLocaleString()}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleDeleteInquiry(c.id)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                </div>
              ))
            )}
          </div>
        )}
      </main>

      {/* Add / Edit Project Modal */}
      {formOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#211C1C]/70 p-4 backdrop-blur-xs"
          onClick={() => setFormOpen(false)}
        >
          <div
            className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#E9D9BD] bg-[#FAF8F3] p-6 shadow-2xl sm:p-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#E9D9BD] pb-4">
              <h2 className="font-display text-xl font-bold text-[#4F1919]">
                {editingId !== null ? 'Edit Website Project' : 'Add New Website Project'}
              </h2>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="rounded-lg p-1.5 text-[#4F1919]/60 hover:bg-[#E9D9BD]/50 hover:text-[#4F1919]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProject} className="mt-5 space-y-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-semibold text-[#211C1C]">
                    Project Name <span className="text-[#4F1919]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g., Horizon Realty Portal"
                    className="mt-1 w-full rounded-xl border border-[#E9D9BD] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#4F1919]"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-[#211C1C]">
                    Category <span className="text-[#4F1919]">*</span>
                  </label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-[#E9D9BD] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#4F1919]"
                  >
                    {PROJECT_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#211C1C]">
                  Live Website URL <span className="text-[#4F1919]">*</span>
                </label>
                <div className="mt-1 flex flex-col gap-2 sm:flex-row">
                  <input
                    type="url"
                    required
                    value={form.url}
                    onChange={(e) => setForm({ ...form, url: e.target.value })}
                    placeholder="https://example.com"
                    className="flex-1 rounded-xl border border-[#E9D9BD] bg-white px-3.5 py-2.5 font-mono text-sm outline-none focus:border-[#4F1919]"
                  />
                  <button
                    type="button"
                    onClick={handleAutoCapture}
                    disabled={capturing}
                    className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-[#4F1919]/25 bg-[#E9D9BD]/60 px-3.5 py-2.5 text-xs font-bold text-[#4F1919] hover:bg-[#E9D9BD] disabled:opacity-60"
                  >
                    <Camera className="h-4 w-4" />
                    {capturing ? 'Capturing...' : 'Auto-Capture Preview'}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#211C1C]">
                  Website Screenshot / Preview Image
                </label>
                <div className="mt-1.5 flex flex-col gap-3 rounded-xl border border-dashed border-[#4F1919]/30 bg-white p-4 sm:flex-row sm:items-center">
                  {form.screenshotUrl ? (
                    <img
                      src={form.screenshotUrl}
                      alt="Preview"
                      className="h-20 w-32 rounded-lg border border-[#E9D9BD] object-cover object-top"
                    />
                  ) : (
                    <div className="flex h-20 w-32 items-center justify-center rounded-lg bg-[#E9D9BD]/40 text-xs text-[#4F1919]/60">
                      No image
                    </div>
                  )}

                  <div className="flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#FAF8F3] px-3.5 py-2 text-xs font-semibold text-[#4F1919] ring-1 ring-[#E9D9BD] hover:bg-[#E9D9BD]/40">
                        <Upload className="h-3.5 w-3.5" />
                        {uploading ? 'Uploading...' : 'Upload Screenshot'}
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          onChange={handleFileUpload}
                          className="hidden"
                        />
                      </label>
                      {form.screenshotUrl && (
                        <button
                          type="button"
                          onClick={() => setForm({ ...form, screenshotUrl: '' })}
                          className="text-xs font-medium text-rose-600 hover:underline"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                    <p className="mt-1.5 text-xs text-[#211C1C]/60">
                      PNG, JPG, or WEBP (max 5MB), or use Auto-Capture Preview.
                    </p>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#211C1C]">
                  Project Description <span className="text-[#4F1919]">*</span>
                </label>
                <textarea
                  rows={3}
                  required
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Describe the website's purpose, design, and client value..."
                  className="mt-1 w-full rounded-xl border border-[#E9D9BD] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#4F1919]"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-semibold text-[#211C1C]">
                    Main Features (one per line)
                  </label>
                  <textarea
                    rows={3}
                    value={form.featuresText}
                    onChange={(e) => setForm({ ...form, featuresText: e.target.value })}
                    placeholder={'Responsive mobile-first UI\nOnline booking inquiry\nSEO-optimized pages'}
                    className="mt-1 w-full rounded-xl border border-[#E9D9BD] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#4F1919]"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-[#211C1C]">
                    Technologies Used (comma-separated)
                  </label>
                  <textarea
                    rows={3}
                    value={form.technologiesText}
                    onChange={(e) => setForm({ ...form, technologiesText: e.target.value })}
                    placeholder="React, Tailwind CSS, Vite"
                    className="mt-1 w-full rounded-xl border border-[#E9D9BD] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#4F1919]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-sm font-semibold text-[#211C1C]">
                    Display Order
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={form.displayOrder}
                    onChange={(e) =>
                      setForm({ ...form, displayOrder: Number(e.target.value) || 1 })
                    }
                    className="mt-1 w-full rounded-xl border border-[#E9D9BD] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#4F1919]"
                  />
                </div>

                <div className="flex items-end pb-2">
                  <label className="inline-flex cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      checked={form.isFeatured}
                      onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
                      className="h-4 w-4 rounded border-[#E9D9BD] text-[#4F1919]"
                    />
                    <span className="text-sm font-semibold text-[#211C1C]">Featured</span>
                  </label>
                </div>

                <div className="flex items-end pb-2">
                  <label className="inline-flex cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      checked={form.isActive}
                      onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                      className="h-4 w-4 rounded border-[#E9D9BD] text-[#4F1919]"
                    />
                    <span className="text-sm font-semibold text-[#211C1C]">
                      Active (Public)
                    </span>
                  </label>
                </div>
              </div>

              {formError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                  {formError}
                </div>
              )}

              <div className="flex justify-end gap-3 border-t border-[#E9D9BD] pt-4">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="rounded-xl border border-[#E9D9BD] bg-white px-4 py-2.5 text-sm font-semibold text-[#4F1919]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-[#4F1919] px-5 py-2.5 text-sm font-bold text-[#FAF8F3] hover:bg-[#3B1212] disabled:opacity-60"
                >
                  {saving ? 'Saving...' : editingId !== null ? 'Save Changes' : 'Publish Project'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add / Edit Service Modal */}
      {svcOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#211C1C]/70 p-4 backdrop-blur-xs"
          onClick={() => setSvcOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-[#E9D9BD] bg-[#FAF8F3] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="font-display text-lg font-bold text-[#4F1919]">
              {editingSvcId !== null ? 'Edit Service' : 'Add Service'}
            </h2>
            <form onSubmit={handleSaveService} className="mt-4 space-y-4">
              <div>
                <label className="block text-sm font-semibold text-[#211C1C]">Title</label>
                <input
                  type="text"
                  required
                  value={svcForm.title}
                  onChange={(e) => setSvcForm({ ...svcForm, title: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#E9D9BD] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#4F1919]"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-[#211C1C]">Description</label>
                <textarea
                  rows={3}
                  required
                  value={svcForm.description}
                  onChange={(e) => setSvcForm({ ...svcForm, description: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#E9D9BD] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#4F1919]"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-[#211C1C]">Icon</label>
                  <select
                    value={svcForm.icon}
                    onChange={(e) => setSvcForm({ ...svcForm, icon: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-[#E9D9BD] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#4F1919]"
                  >
                    {SERVICE_ICONS.map((ic) => (
                      <option key={ic} value={ic}>
                        {ic}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex items-end pb-2">
                  <label className="inline-flex cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      checked={svcForm.isActive}
                      onChange={(e) => setSvcForm({ ...svcForm, isActive: e.target.checked })}
                      className="h-4 w-4 rounded border-[#E9D9BD] text-[#4F1919]"
                    />
                    <span className="text-sm font-semibold text-[#211C1C]">Active</span>
                  </label>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSvcOpen(false)}
                  className="rounded-xl border border-[#E9D9BD] bg-white px-4 py-2 text-sm font-semibold text-[#4F1919]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={svcSaving}
                  className="rounded-xl bg-[#4F1919] px-4 py-2 text-sm font-bold text-[#FAF8F3] hover:bg-[#3B1212]"
                >
                  {svcSaving ? 'Saving...' : 'Save Service'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Change Password Modal */}
      {pwOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#211C1C]/70 p-4 backdrop-blur-xs"
          onClick={() => setPwOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-[#E9D9BD] bg-[#FAF8F3] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="font-display text-lg font-bold text-[#4F1919]">Change Admin Password</h2>
            <form onSubmit={handleChangePassword} className="mt-4 space-y-4">
              <div>
                <label className="block text-sm font-semibold text-[#211C1C]">
                  Current Password
                </label>
                <input
                  type="password"
                  required
                  value={currentPw}
                  onChange={(e) => setCurrentPw(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#E9D9BD] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#4F1919]"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-[#211C1C]">
                  New Password (min 8 chars)
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={newPw}
                  onChange={(e) => setNewPw(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#E9D9BD] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#4F1919]"
                />
              </div>
              {pwError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                  {pwError}
                </div>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPwOpen(false)}
                  className="rounded-xl border border-[#E9D9BD] bg-white px-4 py-2 text-sm font-semibold text-[#4F1919]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={pwSaving}
                  className="rounded-xl bg-[#4F1919] px-4 py-2 text-sm font-bold text-[#FAF8F3] hover:bg-[#3B1212]"
                >
                  {pwSaving ? 'Updating...' : 'Update Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
