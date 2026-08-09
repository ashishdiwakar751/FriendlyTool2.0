import type { ILandingService, LandingSEOConfig } from './landing.interface.js';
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

export class LandingService implements ILandingService {
  private static instance: LandingService;

  public static getInstance(): LandingService {
    if (!LandingService.instance) {
      LandingService.instance = new LandingService();
    }
    return LandingService.instance;
  }

  public getPlatformStats(): PlatformStat[] {
    return [
      {
        id: 'stat-files',
        label: 'Files Processed',
        value: '5M+',
        description: 'Successfully processed documents and images',
        iconName: 'FileCheck',
        trend: '+24% this month',
      },
      {
        id: 'stat-uptime',
        label: 'Platform Uptime',
        value: '99.99%',
        description: 'Enterprise grade infrastructure resilience',
        iconName: 'ShieldCheck',
        trend: '100% SLA',
      },
      {
        id: 'stat-users',
        label: 'Active Users',
        value: '100K+',
        description: 'Creators, professionals & enterprise teams',
        iconName: 'Users',
        trend: 'Global reach',
      },
      {
        id: 'stat-speed',
        label: 'Avg Processing Speed',
        value: '< 0.8s',
        description: 'Ultra fast GPU & multi-core cloud pipeline',
        iconName: 'Zap',
        trend: 'Real-time response',
      },
    ];
  }

  public getFeatures(): FeatureItem[] {
    return [
      {
        id: 'feat-fast',
        title: 'Fast Processing',
        description: 'Multi-threaded cloud engine processes large PDFs and high-res media files in seconds.',
        icon: 'Zap',
        badge: 'High Speed',
        category: 'performance',
      },
      {
        id: 'feat-secure',
        title: 'Secure Files',
        description: 'End-to-end 256-bit encryption. Automatic file purge after processing guarantees privacy.',
        icon: 'Shield',
        badge: 'Zero Storage',
        category: 'security',
      },
      {
        id: 'feat-ai',
        title: 'AI Powered',
        description: 'Advanced Optical Character Recognition, document chat, auto-summarization, and smart translation.',
        icon: 'Sparkles',
        badge: 'Gemini & OpenAI',
        category: 'intelligence',
      },
      {
        id: 'feat-cloud',
        title: 'Cloud Storage',
        description: 'Seamlessly import and export directly from Google Drive, Dropbox, or custom cloud buckets.',
        icon: 'Cloud',
        badge: 'Integrations',
        category: 'cloud',
      },
      {
        id: 'feat-cross',
        title: 'Cross Platform',
        description: 'Fully responsive and optimized experience across Desktop, Tablet, and Mobile browsers.',
        icon: 'Smartphone',
        badge: 'Universal',
        category: 'usability',
      },
      {
        id: 'feat-quality',
        title: 'High Quality Output',
        description: 'Vector PDF preservation, intelligent image compression, and pristine OCR layout reconstruction.',
        icon: 'CheckCircle2',
        badge: 'Lossless Quality',
        category: 'quality',
      },
    ];
  }

  public getFeaturedTools(category: ToolCategory = 'all', searchQuery = ''): ToolPreviewItem[] {
    const allTools: ToolPreviewItem[] = [
      // PDF Tools
      {
        id: 'pdf-merge',
        title: 'Merge PDF',
        description: 'Combine multiple PDF files into a single organized document seamlessly.',
        category: 'pdf',
        iconName: 'FileText',
        tag: 'PDF Essential',
        isPopular: true,
        href: '/pdf',
      },
      {
        id: 'pdf-compress',
        title: 'Compress PDF',
        description: 'Reduce PDF file size without compromising document quality or image clarity.',
        category: 'pdf',
        iconName: 'FileDigit',
        tag: 'Optimizer',
        isPopular: true,
        href: '/pdf',
      },
      {
        id: 'pdf-convert',
        title: 'Convert PDF',
        description: 'Transform PDF files to Word, Excel, PowerPoint, PNG, and HTML with high accuracy.',
        category: 'pdf',
        iconName: 'ArrowLeftRight',
        tag: 'Converter',
        href: '/pdf',
      },
      {
        id: 'pdf-split',
        title: 'Split PDF',
        description: 'Extract specific pages or break large documents into separate PDF files.',
        category: 'pdf',
        iconName: 'Scissors',
        tag: 'Editor',
        href: '/pdf',
      },

      // Image Tools
      {
        id: 'img-bg-remover',
        title: 'Background Remover',
        description: 'AI-driven instantaneous background removal for product photos and portraits.',
        category: 'image',
        iconName: 'Image',
        tag: 'AI Vision',
        isPopular: true,
        isNew: true,
        href: '/image',
      },
      {
        id: 'img-compress',
        title: 'Image Compressor',
        description: 'Smart lossy and lossless compression for WEBP, PNG, JPG, and AVIF images.',
        category: 'image',
        iconName: 'Minimize2',
        tag: 'Optimization',
        href: '/image',
      },
      {
        id: 'img-converter',
        title: 'Image Converter',
        description: 'Batch convert image formats with exact color profile preservation.',
        category: 'image',
        iconName: 'FileType',
        tag: 'Format Switch',
        href: '/image',
      },

      // AI Tools
      {
        id: 'ai-ocr',
        title: 'Smart OCR Engine',
        description: 'Extract structured text, tables, and handwriting from scanned documents with 99%+ accuracy.',
        category: 'ai',
        iconName: 'ScanText',
        tag: 'AI OCR',
        isPopular: true,
        href: '/ai',
      },
      {
        id: 'ai-summarizer',
        title: 'AI Document Summarizer',
        description: 'Generate concise executive summaries, key bullet points, and actionable takeaways.',
        category: 'ai',
        iconName: 'BrainCircuit',
        tag: 'Summarization',
        isPopular: true,
        isNew: true,
        href: '/ai',
      },
      {
        id: 'ai-chat',
        title: 'Document Chat Engine',
        description: 'Interactive conversational Q&A with your multi-page PDF documents.',
        category: 'ai',
        iconName: 'MessageSquareText',
        tag: 'Interactive AI',
        isNew: true,
        href: '/ai',
      },
      {
        id: 'ai-translator',
        title: 'Global Translation',
        description: 'Translate documents while preserving original formatting across 100+ languages.',
        category: 'ai',
        iconName: 'Languages',
        tag: 'Multilingual',
        href: '/ai',
      },
    ];

    let filtered = allTools;

    if (category !== 'all') {
      filtered = filtered.filter((tool) => tool.category === category);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      filtered = filtered.filter(
        (tool) =>
          tool.title.toLowerCase().includes(q) ||
          tool.description.toLowerCase().includes(q) ||
          tool.tag.toLowerCase().includes(q)
      );
    }

    return filtered;
  }

  public getWorkflowSteps(): WorkflowStep[] {
    return [
      {
        stepNumber: 1,
        title: 'Upload File',
        description: 'Drag and drop your document, PDF, or image into the file processor or pick from cloud storage.',
        iconName: 'UploadCloud',
      },
      {
        stepNumber: 2,
        title: 'Select AI Tool / Action',
        description: 'Choose your desired operation—conversion, background removal, OCR text extraction, or AI chat.',
        iconName: 'Sliders',
      },
      {
        stepNumber: 3,
        title: 'Instant Cloud Processing',
        description: 'Our high-speed GPU microservices process and optimize your file in under a second.',
        iconName: 'Cpu',
      },
      {
        stepNumber: 4,
        title: 'Download & Share',
        description: 'Retrieve your output file immediately or share secure temporary download links.',
        iconName: 'Download',
      },
    ];
  }

  public getPricingTiers(): PricingTier[] {
    return [
      {
        id: 'plan-free',
        name: 'Free',
        tagline: 'Ideal for occasional document processing',
        priceMonthly: 0,
        priceYearly: 0,
        description: 'Get started with essential PDF & Image tools at zero cost.',
        features: [
          'Up to 10 file tasks per day',
          'Standard processing speed',
          'Max file size 25MB',
          'Basic PDF & Image tools',
          'Automated 24h file purge',
          'Community support',
        ],
        buttonText: 'Get Started Free',
        buttonVariant: 'outline',
      },
      {
        id: 'plan-pro',
        name: 'Pro',
        tagline: 'Best for professionals & power users',
        priceMonthly: 9,
        priceYearly: 7,
        description: 'Unlock unlimited processing, AI tools, and maximum speeds.',
        features: [
          'Unlimited daily file operations',
          'Priority GPU cloud execution',
          'Max file size 500MB',
          'Smart OCR & AI Summarizer engine',
          'Document Chat & Global Translation',
          'Batch processing up to 50 files',
          '24/7 Priority support',
        ],
        popular: true,
        buttonText: 'Start 14-Day Free Trial',
        buttonVariant: 'primary',
      },
      {
        id: 'plan-business',
        name: 'Business',
        tagline: 'Designed for growing teams & organizations',
        priceMonthly: 29,
        priceYearly: 24,
        description: 'Shared workspaces, team permissions, and API key access.',
        features: [
          'Everything in Pro plan',
          'Up to 10 team seats included',
          'REST API Access (10,000 req/mo)',
          'Custom cloud storage routing',
          'Admin analytics & audit logging',
          'Dedicated account manager',
        ],
        buttonText: 'Get Business Plan',
        buttonVariant: 'secondary',
      },
      {
        id: 'plan-enterprise',
        name: 'Enterprise',
        tagline: 'For high-volume & custom compliance needs',
        priceMonthly: 99,
        priceYearly: 79,
        description: 'Custom SLA, dedicated VPC infrastructure, and custom AI fine-tuning.',
        features: [
          'Unlimited team seats & API requests',
          'Custom AI model fine-tuning',
          'Dedicated VPC deployment',
          'SOC2 & HIPAA compliance options',
          'Custom retention & security policies',
          '99.99% Uptime SLA',
        ],
        buttonText: 'Contact Sales',
        buttonVariant: 'outline',
      },
    ];
  }

  public getTestimonials(): Testimonial[] {
    return [
      {
        id: 'test-1',
        name: 'Sarah Jenkins',
        role: 'Lead Product Designer',
        company: 'Apex Design Co.',
        rating: 5,
        comment:
          'FriendlyTool has completely replaced three different paid tools for our agency. The AI background remover and PDF compressor are ridiculously fast and accurate!',
        verified: true,
      },
      {
        id: 'test-2',
        name: 'David Chen',
        role: 'Senior Software Architect',
        company: 'CloudScale Tech',
        rating: 5,
        comment:
          'The OCR pipeline and document chat engines are game-changers for analyzing long legal contracts. What used to take hours now takes 30 seconds.',
        verified: true,
      },
      {
        id: 'test-3',
        name: 'Elena Rostova',
        role: 'Operations Director',
        company: 'FinGlobal Media',
        rating: 5,
        comment:
          'Zero-retention security and end-to-end encryption gave our compliance team peace of mind. Highly recommend for any corporate environment.',
        verified: true,
      },
    ];
  }

  public getFAQItems(category = 'all', searchQuery = ''): FAQItem[] {
    const items: FAQItem[] = [
      {
        id: 'faq-1',
        question: 'Is FriendlyTool really safe and secure for sensitive files?',
        answer:
          'Yes! Security is our foundational priority. All file uploads are encrypted via TLS in transit and AES-256 at rest. Processed files are automatically and permanently purged from our servers after 24 hours (or immediately upon request). We never sell or train public AI models on your data.',
        category: 'security',
      },
      {
        id: 'faq-2',
        question: 'What are the file size limits on the Free vs Pro plans?',
        answer:
          'The Free plan allows files up to 25MB each. Pro and Business tier users can upload files up to 500MB each, with support for batch uploading up to 50 files simultaneously.',
        category: 'pricing',
      },
      {
        id: 'faq-3',
        question: 'How accurate is the Smart AI OCR text extraction?',
        answer:
          'Our AI OCR engine achieves over 99% accuracy across standard typography, multi-column articles, financial tables, and scanned documents in over 100 languages.',
        category: 'ai',
      },
      {
        id: 'faq-4',
        question: 'Can I cancel or change my subscription plan at any time?',
        answer:
          'Absolutely. You can upgrade, downgrade, or cancel your subscription whenever you want directly from your Account Dashboard with no hidden fees or cancellation periods.',
        category: 'pricing',
      },
      {
        id: 'faq-5',
        question: 'Do you offer REST API access for automated document workflows?',
        answer:
          'Yes! Business and Enterprise plans come with developer API keys to seamlessly trigger PDF conversions, image compression, and AI summarization programmatically.',
        category: 'tools',
      },
    ];

    let filtered = items;

    if (category !== 'all') {
      filtered = filtered.filter((item) => item.category === category);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      filtered = filtered.filter(
        (item) => item.question.toLowerCase().includes(q) || item.answer.toLowerCase().includes(q)
      );
    }

    return filtered;
  }

  public getTrustedCompanies(): TrustedCompany[] {
    return [
      { id: 'comp-1', name: 'TechCorp', logoText: 'TECHCORP' },
      { id: 'comp-2', name: 'Innovate AI', logoText: 'INNOVATE' },
      { id: 'comp-3', name: 'CloudScale', logoText: 'CLOUDSCALE' },
      { id: 'comp-4', name: 'DataFlow', logoText: 'DATAFLOW' },
      { id: 'comp-5', name: 'NextGen', logoText: 'NEXTGEN' },
    ];
  }

  public getSEOConfig(): LandingSEOConfig {
    return {
      title: 'FriendlyTool — Smart PDF, Image & AI Document Suite',
      description:
        'Transform, convert, edit, and analyze documents, PDFs, and images with AI speed. Fast, end-to-end encrypted, and accessible on any device.',
      openGraph: {
        title: 'FriendlyTool — Smart PDF, Image & AI Document Suite',
        description:
          'All-in-one document processing platform powered by high-speed GPU AI engines. Try free today!',
        type: 'website',
        url: 'https://friendlytool.com',
        siteName: 'FriendlyTool',
        images: [
          {
            url: 'https://friendlytool.com/og-image.png',
            width: 1200,
            height: 630,
            alt: 'FriendlyTool Hero Banner',
          },
        ],
      },
      structuredData: {
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        name: 'FriendlyTool',
        operatingSystem: 'All',
        applicationCategory: 'BusinessApplication',
        offers: {
          '@type': 'Offer',
          price: '0.00',
          priceCurrency: 'USD',
        },
        aggregateRating: {
          '@type': 'AggregateRating',
          ratingValue: '4.9',
          ratingCount: '2540',
        },
      },
    };
  }
}

export const landingService = LandingService.getInstance();
