export const PROJECT_CATEGORIES = [
  'Business Websites',
  'E-commerce Websites',
  'Educational Websites',
  'Tours & Travel Websites',
  'Real Estate Websites',
  'Service Websites',
  'Custom Web Applications',
  'Other Projects',
] as const;

export type ProjectCategory = (typeof PROJECT_CATEGORIES)[number];

export interface Project {
  id: number;
  name: string;
  url: string;
  description: string;
  features: string[];
  category: ProjectCategory;
  technologies: string[];
  screenshotUrl: string;
  isFeatured: boolean;
  isActive: boolean;
  displayOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface ServiceItem {
  id: number;
  title: string;
  description: string;
  icon: string;
  displayOrder: number;
  isActive: boolean;
}

export interface SiteSettings {
  hero_heading: string;
  hero_subheading: string;
  about_heading: string;
  about_subheading: string;
  about_body: string;
  contact_company: string;
  contact_phone: string;
  contact_email: string;
  contact_whatsapp: string;
  contact_address: string;
  social_linkedin: string;
  social_instagram: string;
  social_twitter: string;
  social_facebook: string;
}

export interface PortfolioStats {
  totalWebsitesDeveloped: number;
  totalProjects: number;
  categoriesOfProjects: number;
  activeCategoriesCount: number;
  totalAvailableCategories: number;
  featuredCount: number;
  categoryBreakdown: { category: string; count: number }[];
}

export interface ContactInquiry {
  id: number;
  name: string;
  email: string;
  company: string;
  subject: string;
  message: string;
  createdAt: string;
}
