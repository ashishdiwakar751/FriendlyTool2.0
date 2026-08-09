import React, { useState, useEffect, useMemo } from 'react';
import { landingService } from './landing.service.js';
import type { ToolCategory } from './landing.types.js';
import { Navbar } from './Navbar.js';
import { HeroSection } from './HeroSection.js';
import { FeaturesSection } from './FeaturesSection.js';
import { ToolsSection } from './ToolsSection.js';
import { HowItWorksSection } from './HowItWorksSection.js';
import { PricingSection } from './PricingSection.js';
import { TestimonialsSection } from './TestimonialsSection.js';
import { FAQSection } from './FAQSection.js';
import { CTASection } from './CTASection.js';
import { Footer } from './Footer.js';

export const LandingPage: React.FC = () => {
  // State for Tools section filtering
  const [toolCategory, setToolCategory] = useState<ToolCategory>('all');
  const [toolSearchQuery, setToolSearchQuery] = useState('');

  // State for Pricing billing toggle
  const [isYearlyBilling, setIsYearlyBilling] = useState(false);

  // State for FAQ filtering
  const [faqCategory, setFaqCategory] = useState('all');
  const [faqSearchQuery, setFaqSearchQuery] = useState('');

  // Fetch static business data from LandingService
  const stats = useMemo(() => landingService.getPlatformStats(), []);
  const features = useMemo(() => landingService.getFeatures(), []);
  const workflowSteps = useMemo(() => landingService.getWorkflowSteps(), []);
  const pricingTiers = useMemo(() => landingService.getPricingTiers(), []);
  const testimonials = useMemo(() => landingService.getTestimonials(), []);
  const trustedCompanies = useMemo(() => landingService.getTrustedCompanies(), []);
  const seoConfig = useMemo(() => landingService.getSEOConfig(), []);

  // Filtered tools based on active state
  const tools = useMemo(
    () => landingService.getFeaturedTools(toolCategory, toolSearchQuery),
    [toolCategory, toolSearchQuery]
  );

  // Filtered FAQ items based on active state
  const faqItems = useMemo(
    () => landingService.getFAQItems(faqCategory, faqSearchQuery),
    [faqCategory, faqSearchQuery]
  );

  // Dynamic SEO Injection Effect
  useEffect(() => {
    // 1. Title & Meta Description
    document.title = seoConfig.title;

    let metaDesc = document.querySelector('meta[name="description"]');
    if (!metaDesc) {
      metaDesc = document.createElement('meta');
      metaDesc.setAttribute('name', 'description');
      document.head.appendChild(metaDesc);
    }
    metaDesc.setAttribute('content', seoConfig.description);

    // 2. OpenGraph Meta Tags
    const ogTags = [
      { property: 'og:title', content: seoConfig.openGraph.title },
      { property: 'og:description', content: seoConfig.openGraph.description },
      { property: 'og:type', content: seoConfig.openGraph.type },
      { property: 'og:url', content: seoConfig.openGraph.url },
      { property: 'og:site_name', content: seoConfig.openGraph.siteName },
    ];

    ogTags.forEach((tag) => {
      let el = document.querySelector(`meta[property="${tag.property}"]`);
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute('property', tag.property);
        document.head.appendChild(el);
      }
      el.setAttribute('content', tag.content);
    });

    // 3. Structured Data JSON-LD Script
    const scriptId = 'friendlytool-landing-jsonld';
    let scriptEl = document.getElementById(scriptId) as HTMLScriptElement | null;
    if (!scriptEl) {
      scriptEl = document.createElement('script');
      scriptEl.id = scriptId;
      scriptEl.type = 'application/ld+json';
      document.head.appendChild(scriptEl);
    }
    scriptEl.textContent = JSON.stringify(seoConfig.structuredData);

    return () => {
      // Optional cleanup if navigating away
    };
  }, [seoConfig]);

  const handleNavigateSection = React.useCallback((sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  }, []);

  const handleExploreClick = React.useCallback(() => {
    handleNavigateSection('tools');
  }, [handleNavigateSection]);

  const handleToggleBilling = React.useCallback(() => {
    setIsYearlyBilling((prev) => !prev);
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans selection:bg-indigo-500 selection:text-white">
      {/* 1. Sticky Navigation */}
      <Navbar onNavigateSection={handleNavigateSection} />

      {/* 2. Main Hero Section */}
      <HeroSection
        stats={stats}
        trustedCompanies={trustedCompanies}
        onExploreClick={handleExploreClick}
        onUploadClick={handleExploreClick}
      />

      {/* 3. Key Platform Features */}
      <FeaturesSection features={features} />

      {/* 4. Tools Catalog Preview */}
      <ToolsSection
        tools={tools}
        activeCategory={toolCategory}
        searchQuery={toolSearchQuery}
        onCategoryChange={setToolCategory}
        onSearchChange={setToolSearchQuery}
      />

      {/* 5. How It Works Workflow */}
      <HowItWorksSection steps={workflowSteps} />

      {/* 6. Pricing Preview */}
      <PricingSection
        tiers={pricingTiers}
        isYearly={isYearlyBilling}
        onToggleBilling={handleToggleBilling}
      />

      {/* 7. Testimonials */}
      <TestimonialsSection testimonials={testimonials} />

      {/* 8. FAQ Section */}
      <FAQSection
        faqItems={faqItems}
        activeCategory={faqCategory}
        searchQuery={faqSearchQuery}
        onCategoryChange={setFaqCategory}
        onSearchChange={setFaqSearchQuery}
      />

      {/* 9. High-Impact Call to Action */}
      <CTASection />

      {/* 10. Footer */}
      <Footer onNavigateSection={handleNavigateSection} />
    </div>
  );
};

export default LandingPage;
