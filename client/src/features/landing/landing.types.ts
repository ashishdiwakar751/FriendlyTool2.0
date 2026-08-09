export type ToolCategory = 'all' | 'pdf' | 'image' | 'ai';

export interface FeatureItem {
  id: string;
  title: string;
  description: string;
  icon: string;
  badge?: string;
  category: 'performance' | 'security' | 'intelligence' | 'cloud' | 'usability' | 'quality';
}

export interface ToolPreviewItem {
  id: string;
  title: string;
  description: string;
  category: 'pdf' | 'image' | 'ai';
  iconName: string;
  tag: string;
  isPopular?: boolean;
  isNew?: boolean;
  href: string;
}

export interface PricingTier {
  id: string;
  name: string;
  tagline: string;
  priceMonthly: number;
  priceYearly: number;
  description: string;
  features: string[];
  popular?: boolean;
  buttonText: string;
  buttonVariant: 'primary' | 'secondary' | 'outline';
}

export interface Testimonial {
  id: string;
  name: string;
  role: string;
  company: string;
  avatarUrl?: string;
  rating: number;
  comment: string;
  verified: boolean;
}

export interface FAQItem {
  id: string;
  question: string;
  answer: string;
  category: 'general' | 'security' | 'pricing' | 'tools' | 'ai';
}

export interface PlatformStat {
  id: string;
  label: string;
  value: string;
  description: string;
  iconName: string;
  trend?: string;
}

export interface TrustedCompany {
  id: string;
  name: string;
  logoText: string;
}

export interface WorkflowStep {
  stepNumber: number;
  title: string;
  description: string;
  iconName: string;
}
