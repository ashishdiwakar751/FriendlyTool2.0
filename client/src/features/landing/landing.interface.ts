import type {
  FeatureItem,
  ToolCategory,
  ToolPreviewItem,
  PricingTier,
  Testimonial,
  FAQItem,
  PlatformStat,
  TrustedCompany,
  WorkflowStep,
} from './landing.types.js';

export interface LandingSEOConfig {
  title: string;
  description: string;
  openGraph: {
    title: string;
    description: string;
    type: string;
    url: string;
    siteName: string;
    images: Array<{
      url: string;
      width: number;
      height: number;
      alt: string;
    }>;
  };
  structuredData: Record<string, unknown>;
}

export interface ILandingService {
  getPlatformStats(): PlatformStat[];
  getFeatures(): FeatureItem[];
  getFeaturedTools(category?: ToolCategory, searchQuery?: string): ToolPreviewItem[];
  getWorkflowSteps(): WorkflowStep[];
  getPricingTiers(): PricingTier[];
  getTestimonials(): Testimonial[];
  getFAQItems(category?: string, searchQuery?: string): FAQItem[];
  getTrustedCompanies(): TrustedCompany[];
  getSEOConfig(): LandingSEOConfig;
}

export interface NavbarProps {
  onNavigateSection?: (sectionId: string) => void;
}

export interface HeroSectionProps {
  stats: PlatformStat[];
  trustedCompanies: TrustedCompany[];
  onUploadClick?: () => void;
  onExploreClick?: () => void;
}

export interface FeaturesSectionProps {
  features: FeatureItem[];
}

export interface ToolsSectionProps {
  tools: ToolPreviewItem[];
  activeCategory: ToolCategory;
  searchQuery: string;
  onCategoryChange: (category: ToolCategory) => void;
  onSearchChange: (query: string) => void;
}

export interface HowItWorksSectionProps {
  steps: WorkflowStep[];
}

export interface PricingSectionProps {
  tiers: PricingTier[];
  isYearly: boolean;
  onToggleBilling: () => void;
}

export interface TestimonialsSectionProps {
  testimonials: Testimonial[];
}

export interface FAQSectionProps {
  faqItems: FAQItem[];
  activeCategory: string;
  searchQuery: string;
  onCategoryChange: (cat: string) => void;
  onSearchChange: (query: string) => void;
}

export interface CTASectionProps {
  onPrimaryClick?: () => void;
  onSecondaryClick?: () => void;
}

export interface FooterProps {
  onNavigateSection?: (sectionId: string) => void;
}
