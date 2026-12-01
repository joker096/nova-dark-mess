/**
 * ОРД (Оператор рекламных данных) Integration.
 * 
 * Integrates with Russian advertising data operators for ERID generation
 * and ЕРИР reporting. Supports major operators: Яндекс, VK, МТС, Авито, etc.
 * 
 * Documentation: https://ord.gov.ru/ (official registry)
 * API specs vary by operator - this provides a unified interface.
 */

import { createHash } from 'crypto';

export type OrdOperator = 
  | 'yandex'
  | 'vk'
  | 'mt'
  | 'avito'
  | 'ok'
  | 'telegram'
  | 'google'
  | 'myTarget'
  | 'sber'
  | 'ozon'
  | 'wildberries';

export interface OrdCredentials {
  operator: OrdOperator;
  clientId: string;
  clientSecret: string;
  apiKey?: string;
  tokenUrl?: string;
  baseUrl?: string;
}

export interface OrdAdRegistration {
  advertiserName: string;
  advertiserInn?: string;
  advertiserOgrn?: string;
  campaignName: string;
  creativeTitle: string;
  creativeBody: string;
  creativeImageUrl?: string;
  creativeClickUrl: string;
  startDate: string; // ISO 8601
  endDate: string; // ISO 8601
  targeting?: {
    regions?: string[];
    ageFrom?: number;
    ageTo?: number;
    gender?: 'male' | 'female' | 'any';
    interests?: string[];
  };
}

export interface OrdRegistrationResponse {
  erid: string;
  ordOperator: OrdOperator;
  registrationId: string;
  registeredAt: string;
  status: 'registered' | 'pending' | 'rejected';
  rejectionReason?: string;
}

export interface OrdReportPayload {
  erid: string;
  impressions: number;
  clicks: number;
  costRub: number;
  periodStart: string;
  periodEnd: string;
}

export interface OrdReportResponse {
  accepted: boolean;
  reportId?: string;
  errors?: string[];
}

/**
 * Known ОРД operators with their API endpoints.
 */
export const ORD_OPERATORS: Record<OrdOperator, { name: string; baseUrl: string; tokenUrl?: string }> = {
  yandex: { name: 'Яндекс', baseUrl: 'https://api.yandex.ru/ord/v1' },
  vk: { name: 'ВКонтакте', baseUrl: 'https://api.vk.com/ord/v1' },
  mt: { name: 'МТС', baseUrl: 'https://ord.mts.ru/api/v1' },
  avito: { name: 'Авито', baseUrl: 'https://api.avito.ru/ord/v1' },
  ok: { name: 'Одноклассники', baseUrl: 'https://api.ok.ru/ord/v1' },
  telegram: { name: 'Telegram Ads', baseUrl: 'https://ads-api.telegram.org/ord/v1' },
  google: { name: 'Google Ads', baseUrl: 'https://ads.googleapis.com/ord/v1' },
  myTarget: { name: 'myTarget', baseUrl: 'https://target.my.com/ord/v1' },
  sber: { name: 'СберМаркетинг', baseUrl: 'https://ord.sbermarketing.ru/api/v1' },
  ozon: { name: 'Озон', baseUrl: 'https://ads.ozon.ru/ord/v1' },
  wildberries: { name: 'Вайлдберриз', baseUrl: 'https://ads.wildberries.ru/ord/v1' },
};

/**
 * Unified ОРД client.
 */
export class OrdClient {
  private credentials: OrdCredentials;
  private accessToken: string | null = null;
  private tokenExpiresAt: number = 0;

  constructor(credentials: OrdCredentials) {
    this.credentials = credentials;
  }

  private async getAccessToken(): Promise<string> {
    if (this.accessToken && Date.now() < this.tokenExpiresAt - 60_000) {
      return this.accessToken;
    }

    const operator = ORD_OPERATORS[this.credentials.operator];
    const tokenUrl = this.credentials.tokenUrl || operator.tokenUrl || `${operator.baseUrl}/token`;

    const response = await fetch(tokenUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': `Basic ${Buffer.from(`${this.credentials.clientId}:${this.credentials.clientSecret}`).toString('base64')}`,
      },
      body: new URLSearchParams({
        grant_type: 'client_credentials',
        scope: 'ord:write ord:read',
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`ОРД token error: ${response.status} ${error}`);
    }

    const data = await response.json();
    this.accessToken = data.access_token;
    this.tokenExpiresAt = Date.now() + (data.expires_in || 3600) * 1000;
    return this.accessToken;
  }

  private async request<T>(path: string, options: RequestInit = {}): Promise<T> {
    const token = await this.getAccessToken();
    const operator = ORD_OPERATORS[this.credentials.operator];
    const baseUrl = this.credentials.baseUrl || operator.baseUrl;

    const response = await fetch(`${baseUrl}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
        ...options.headers,
      },
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`ОРД API error: ${response.status} ${error}`);
    }

    return response.json();
  }

  /**
   * Register an ad creative and get ERID.
   */
  async registerAd(ad: OrdAdRegistration): Promise<OrdRegistrationResponse> {
    return this.request<OrdRegistrationResponse>('/ads/register', {
      method: 'POST',
      body: JSON.stringify(ad),
    });
  }

  /**
   * Get registration status by registration ID.
   */
  async getRegistrationStatus(registrationId: string): Promise<OrdRegistrationResponse> {
    return this.request<OrdRegistrationResponse>(`/ads/${registrationId}`);
  }

  /**
   * Submit impression/click/cost report to ЕРИР.
   */
  async submitReport(report: OrdReportPayload): Promise<OrdReportResponse> {
    return this.request<OrdReportResponse>('/reports', {
      method: 'POST',
      body: JSON.stringify(report),
    });
  }

  /**
   * Batch submit multiple reports.
   */
  async submitBatchReports(reports: OrdReportPayload[]): Promise<OrdReportResponse[]> {
    return this.request<OrdReportResponse[]>('/reports/batch', {
      method: 'POST',
      body: JSON.stringify({ reports }),
    });
  }

  /**
   * Check if an ERID is valid/registered.
   */
  async verifyErid(erid: string): Promise<{ valid: boolean; registration?: OrdRegistrationResponse }> {
    try {
      const reg = await this.request<OrdRegistrationResponse>(`/ads/erid/${erid}`);
      return { valid: true, registration: reg };
    } catch {
      return { valid: false };
    }
  }
}

/**
 * Factory function to create ОРД client from env config.
 */
export function createOrdClientFromEnv(): OrdClient | null {
  const operator = (process.env.ORD_OPERATOR as OrdOperator) || 'yandex';
  const clientId = process.env.ORD_CLIENT_ID;
  const clientSecret = process.env.ORD_CLIENT_SECRET;
  const apiKey = process.env.ORD_API_KEY;

  if (!clientId || !clientSecret) {
    console.warn('[ORD] Credentials not configured, using mock client');
    return null;
  }

  return new OrdClient({ operator, clientId, clientSecret, apiKey });
}

/**
 * Mock ОРД client for development/testing.
 */
export class MockOrdClient extends OrdClient {
  constructor() {
    super({ operator: 'yandex', clientId: 'mock', clientSecret: 'mock' });
  }

  async registerAd(ad: OrdAdRegistration): Promise<OrdRegistrationResponse> {
    // Generate deterministic ERID based on ad content
    const hash = createHash('sha256')
      .update(`${ad.advertiserName}|${ad.campaignName}|${ad.creativeTitle}`)
      .digest('hex')
      .slice(0, 16);
    
    const erid = `2SDnjc${hash.toUpperCase()}`;
    
    return {
      erid,
      ordOperator: 'yandex',
      registrationId: `reg_${Date.now()}_${hash.slice(0, 8)}`,
      registeredAt: new Date().toISOString(),
      status: 'registered',
    };
  }

  async getRegistrationStatus(registrationId: string): Promise<OrdRegistrationResponse> {
    return {
      erid: '2SDnjcERD9A',
      ordOperator: 'yandex',
      registrationId,
      registeredAt: new Date().toISOString(),
      status: 'registered',
    };
  }

  async submitReport(report: OrdReportPayload): Promise<OrdReportResponse> {
    return {
      accepted: true,
      reportId: `report_${Date.now()}`,
    };
  }

  async verifyErid(erid: string): Promise<{ valid: boolean; registration?: OrdRegistrationResponse }> {
    if (erid.startsWith('erid_') || erid.startsWith('2SDnjc')) {
      return {
        valid: true,
        registration: {
          erid,
          ordOperator: 'yandex',
          registrationId: 'mock',
          registeredAt: new Date().toISOString(),
          status: 'registered',
        },
      };
    }
    return { valid: false };
  }
}

/**
 * Calculate 3% advertising tax (Рекламный сбор).
 * Per Government Decree No. 1224 from 15.08.2025.
 */
export function calculateAdTax(revenueRub: number): number {
  const TAX_RATE = 0.03; // 3%
  return Math.round(revenueRub * TAX_RATE * 100) / 100; // round to kopecks
}

/**
 * Format ERID for display (ЕРИД: 2SDnjcErd9a).
 */
export function formatEridForDisplay(erid: string): string {
  if (!erid) return '';
  return `ЕРИД: ${erid}`;
}

/**
 * Validate ERID format.
 */
export function isValidEridFormat(erid: string): boolean {
  // Real ERID format: alphanumeric, typically 10-50 chars
  // Mock format: starts with 'erid_' or '2SDnjc'
  return /^(erid_|2SDnjc)[A-Za-z0-9]{8,}$/.test(erid);
}

export default OrdClient;