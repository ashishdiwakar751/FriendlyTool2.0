/**
 * Admin Foundation - Factory
 * Registry & Factory for Admin Services, Metrics Providers, Analytics Providers,
 * Future Monitoring Providers, and Export Providers.
 * Phase 9.1 — Admin Foundation
 */

import type {
  IAdminAnalyticsProvider,
  IAdminExportProvider,
  IAdminFactory,
  IAdminMetricsProvider,
  IAdminMonitoringProvider,
  IAdminService,
} from './admin.interface.js';
import type { ExportFormat } from './admin.types.js';

export class AdminFactory implements IAdminFactory {
  private static instance: AdminFactory | null = null;

  private adminService: IAdminService | null = null;
  private readonly metricsProviders: Map<string, IAdminMetricsProvider> = new Map();
  private readonly analyticsProviders: Map<string, IAdminAnalyticsProvider> = new Map();
  private readonly monitoringProviders: Map<string, IAdminMonitoringProvider> = new Map();
  private readonly exportProviders: Map<ExportFormat, IAdminExportProvider> = new Map();

  /**
   * Singleton Accessor
   */
  public static getInstance(): AdminFactory {
    if (!AdminFactory.instance) {
      AdminFactory.instance = new AdminFactory();
    }
    return AdminFactory.instance;
  }

  // ==========================================
  // Admin Service Registration & Resolution
  // ==========================================

  public registerAdminService(service: IAdminService): void {
    if (!service) {
      throw new Error('[AdminFactory] Cannot register null or undefined AdminService.');
    }
    this.adminService = service;
  }

  public getAdminService(): IAdminService {
    if (!this.adminService) {
      throw new Error('[AdminFactory] AdminService has not been registered in AdminFactory.');
    }
    return this.adminService;
  }

  // ==========================================
  // Metrics Providers Registration & Resolution
  // ==========================================

  public registerMetricsProvider(provider: IAdminMetricsProvider): void {
    if (!provider || !provider.name) {
      throw new Error('[AdminFactory] MetricsProvider must have a valid name property.');
    }
    this.metricsProviders.set(provider.name.toLowerCase(), provider);
  }

  public getMetricsProvider(name: string): IAdminMetricsProvider | undefined {
    return this.metricsProviders.get(name.toLowerCase());
  }

  public listMetricsProviders(): string[] {
    return Array.from(this.metricsProviders.keys());
  }

  // ==========================================
  // Analytics Providers Registration & Resolution
  // ==========================================

  public registerAnalyticsProvider(provider: IAdminAnalyticsProvider): void {
    if (!provider || !provider.name) {
      throw new Error('[AdminFactory] AnalyticsProvider must have a valid name property.');
    }
    this.analyticsProviders.set(provider.name.toLowerCase(), provider);
  }

  public getAnalyticsProvider(name: string): IAdminAnalyticsProvider | undefined {
    return this.analyticsProviders.get(name.toLowerCase());
  }

  public listAnalyticsProviders(): string[] {
    return Array.from(this.analyticsProviders.keys());
  }

  // ==========================================
  // Monitoring Providers Registration & Resolution
  // ==========================================

  public registerMonitoringProvider(provider: IAdminMonitoringProvider): void {
    if (!provider || !provider.name) {
      throw new Error('[AdminFactory] MonitoringProvider must have a valid name property.');
    }
    this.monitoringProviders.set(provider.name.toLowerCase(), provider);
  }

  public getMonitoringProvider(name: string): IAdminMonitoringProvider | undefined {
    return this.monitoringProviders.get(name.toLowerCase());
  }

  public listMonitoringProviders(): string[] {
    return Array.from(this.monitoringProviders.keys());
  }

  // ==========================================
  // Export Providers Registration & Resolution
  // ==========================================

  public registerExportProvider(provider: IAdminExportProvider): void {
    if (!provider || !provider.format) {
      throw new Error('[AdminFactory] ExportProvider must have a valid format property.');
    }
    this.exportProviders.set(provider.format, provider);
  }

  public getExportProvider(format: ExportFormat): IAdminExportProvider | undefined {
    return this.exportProviders.get(format);
  }

  // ==========================================
  // Reset & Cleanup
  // ==========================================

  public reset(): void {
    this.adminService = null;
    this.metricsProviders.clear();
    this.analyticsProviders.clear();
    this.monitoringProviders.clear();
    this.exportProviders.clear();
  }
}

export const adminFactory = AdminFactory.getInstance();
