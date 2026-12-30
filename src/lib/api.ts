import {
  getSnapshotStats,
  SNAPSHOT_PROJECTS,
  SNAPSHOT_SERVICES,
  SNAPSHOT_SETTINGS,
} from '../data/portfolioSnapshot';
import type {
  ContactInquiry,
  PortfolioStats,
  Project,
  ServiceItem,
  SiteSettings,
} from '../types';

const TOKEN_KEY = 'vcm_admin_token';

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearStoredToken(): void {
  localStorage.removeItem(TOKEN_KEY);
}

async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(options.headers);
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(url, { ...options, headers });
  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error('The API server is temporarily unavailable. Please try again in a moment.');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export async function fetchSiteData(): Promise<{
  settings: SiteSettings;
  services: ServiceItem[];
}> {
  try {
    return await request('/api/site');
  } catch {
    return {
      settings: SNAPSHOT_SETTINGS,
      services: SNAPSHOT_SERVICES,
    };
  }
}

export async function fetchProjects(params?: {
  search?: string;
  category?: string;
  featured?: boolean;
}): Promise<{ projects: Project[] }> {
  const qs = new URLSearchParams();
  if (params?.search) qs.set('search', params.search);
  if (params?.category && params.category !== 'All') qs.set('category', params.category);
  if (params?.featured) qs.set('featured', 'true');
  const query = qs.toString();
  try {
    return await request<{ projects: Project[] }>(`/api/projects${query ? `?${query}` : ''}`);
  } catch {
    let projects = [...SNAPSHOT_PROJECTS];
    const search = (params?.search || '').trim().toLowerCase();
    const category = (params?.category || '').trim();
    if (category && category !== 'All') {
      projects = projects.filter((p) => p.category === category);
    }
    if (params?.featured) {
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
    return { projects };
  }
}

export async function fetchStats(): Promise<PortfolioStats> {
  try {
    return await request<PortfolioStats>('/api/stats');
  } catch {
    return getSnapshotStats();
  }
}

export async function submitContact(payload: {
  name: string;
  email: string;
  company: string;
  subject: string;
  message: string;
}): Promise<{ ok: boolean; message: string }> {
  try {
    return await request<{ ok: boolean; message: string }>('/api/contact', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  } catch (err) {
    if (err instanceof Error && err.message.includes('API server is temporarily unavailable')) {
      throw new Error(
        'Online inquiry submission is not connected right now. Please reach us directly via WhatsApp, phone, or email.'
      );
    }
    throw err;
  }
}

export async function adminLogin(username: string, password: string): Promise<{
  token: string;
  admin: { id: number; username: string };
}> {
  return request('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  });
}

export async function fetchAdminMe(): Promise<{ admin: { sub: number; username: string } }> {
  return request('/api/auth/me');
}

export async function changeAdminPassword(
  currentPassword: string,
  newPassword: string
): Promise<{ ok: boolean; message: string }> {
  return request('/api/auth/change-password', {
    method: 'POST',
    body: JSON.stringify({ currentPassword, newPassword }),
  });
}

export async function fetchAdminProjects(): Promise<{ projects: Project[] }> {
  return request('/api/admin/projects');
}

export async function uploadScreenshot(file: File): Promise<{ screenshotUrl: string }> {
  const formData = new FormData();
  formData.append('screenshot', file);
  return request('/api/admin/upload', {
    method: 'POST',
    body: formData,
  });
}

export async function autoCapturePreview(url: string): Promise<{ screenshotUrl: string }> {
  return request('/api/admin/fetch-preview', {
    method: 'POST',
    body: JSON.stringify({ url }),
  });
}

export interface ProjectInput {
  name: string;
  url: string;
  description: string;
  features: string[];
  category: string;
  technologies: string[];
  screenshotUrl: string;
  isFeatured: boolean;
  isActive: boolean;
  displayOrder: number;
}

export async function createProject(payload: ProjectInput): Promise<{ project: Project }> {
  return request('/api/admin/projects', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateProject(
  id: number,
  payload: Partial<ProjectInput>
): Promise<{ project: Project }> {
  return request(`/api/admin/projects/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export async function deleteProject(id: number): Promise<{ ok: boolean }> {
  return request(`/api/admin/projects/${id}`, {
    method: 'DELETE',
  });
}

export async function fetchAdminServices(): Promise<{ services: ServiceItem[] }> {
  return request('/api/admin/services');
}

export async function createService(payload: {
  title: string;
  description: string;
  icon: string;
  displayOrder: number;
  isActive: boolean;
}): Promise<{ service: ServiceItem }> {
  return request('/api/admin/services', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateService(
  id: number,
  payload: Partial<ServiceItem>
): Promise<{ service: ServiceItem }> {
  return request(`/api/admin/services/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export async function deleteService(id: number): Promise<{ ok: boolean }> {
  return request(`/api/admin/services/${id}`, {
    method: 'DELETE',
  });
}

export async function fetchAdminSettings(): Promise<{ settings: SiteSettings }> {
  return request('/api/admin/settings');
}

export async function updateAdminSettings(
  payload: Partial<SiteSettings>
): Promise<{ settings: SiteSettings }> {
  return request('/api/admin/settings', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export async function fetchContacts(): Promise<{ contacts: ContactInquiry[] }> {
  return request('/api/admin/contacts');
}

export async function deleteContact(id: number): Promise<{ ok: boolean }> {
  return request(`/api/admin/contacts/${id}`, {
    method: 'DELETE',
  });
}
