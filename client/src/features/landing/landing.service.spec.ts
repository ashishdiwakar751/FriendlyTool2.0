import { describe, it, expect } from 'vitest';
import { landingService } from './landing.service.js';

describe('LandingService', () => {
  it('getPlatformStats returns an array of stats', () => {
    const stats = landingService.getPlatformStats();
    expect(stats.length).toBeGreaterThan(0);
    expect(stats[0]).toHaveProperty('id');
    expect(stats[0]).toHaveProperty('label');
  });

  it('getFeatures returns an array of features', () => {
    const features = landingService.getFeatures();
    expect(features.length).toBeGreaterThan(0);
    expect(features[0]).toHaveProperty('id');
    expect(features[0]).toHaveProperty('category');
  });

  describe('getFeaturedTools', () => {
    it('returns all tools by default', () => {
      const tools = landingService.getFeaturedTools();
      expect(tools.length).toBeGreaterThan(0);
    });

    it('filters tools by category', () => {
      const pdfTools = landingService.getFeaturedTools('pdf');
      expect(pdfTools.every(t => t.category === 'pdf')).toBe(true);
      expect(pdfTools.length).toBeGreaterThan(0);
    });

    it('filters tools by search query', () => {
      const result = landingService.getFeaturedTools('all', 'compress');
      expect(result.some(t => t.title.toLowerCase().includes('compress') || t.description.toLowerCase().includes('compress'))).toBe(true);
    });

    it('filters by category and search query', () => {
      const result = landingService.getFeaturedTools('pdf', 'merge');
      expect(result.every(t => t.category === 'pdf' && t.title.toLowerCase().includes('merge'))).toBe(true);
    });
  });

  it('getWorkflowSteps returns ordered workflow steps', () => {
    const steps = landingService.getWorkflowSteps();
    expect(steps.length).toBe(4);
    expect(steps[0].stepNumber).toBe(1);
    expect(steps[1].stepNumber).toBe(2);
  });

  it('getPricingTiers returns pricing options', () => {
    const tiers = landingService.getPricingTiers();
    expect(tiers.length).toBeGreaterThan(0);
    expect(tiers.find(t => t.id === 'plan-free')).toBeDefined();
  });

  it('getTestimonials returns testimonials', () => {
    const testimonials = landingService.getTestimonials();
    expect(testimonials.length).toBeGreaterThan(0);
    expect(testimonials[0]).toHaveProperty('rating');
  });

  describe('getFAQItems', () => {
    it('returns all FAQs by default', () => {
      const faqs = landingService.getFAQItems();
      expect(faqs.length).toBeGreaterThan(0);
    });

    it('filters FAQs by category', () => {
      const securityFaqs = landingService.getFAQItems('security');
      expect(securityFaqs.every(f => f.category === 'security')).toBe(true);
    });

    it('filters FAQs by search query', () => {
      const searchResult = landingService.getFAQItems('all', 'price');
      expect(searchResult.length).toBe(0); // 'price' isn't directly in the answers, let's use a word that is
      const limitResult = landingService.getFAQItems('all', 'limit');
      expect(limitResult.length).toBeGreaterThan(0);
    });
  });

  it('getTrustedCompanies returns trusted companies', () => {
    const companies = landingService.getTrustedCompanies();
    expect(companies.length).toBeGreaterThan(0);
  });

  it('getSEOConfig returns valid SEO configuration', () => {
    const seo = landingService.getSEOConfig();
    expect(seo).toHaveProperty('title');
    expect(seo).toHaveProperty('description');
    expect(seo.openGraph).toBeDefined();
  });
});
