import { API_URL, fetchAPI } from './api.config';
import type {
  ElectronicInvoiceCompanyInfo,
  ElectronicInvoiceConfigStatus,
  ElectronicInvoiceRecord,
  ElectronicInvoiceSequence,
  ElectronicInvoiceWebhookConfig,
  ElectronicInvoiceWebhookLog,
  HistratosRemoteDocument,
} from '@/types/electronic-invoicing';

export interface EmitSaleEcfPayload {
  ecfType: '31' | '32';
  buyerTaxId?: string;
  buyerName?: string;
  buyerAddress?: string;
  buyerPhone?: string;
}

export interface IssueCreditNotePayload {
  modificationReasonId: 1 | 2 | 3 | 4;
  modificationReasonDesc: string;
  customAmount?: number;
  customItemDescription?: string;
}

export interface ConfigureWebhookPayload {
  eventType: 1 | 2;
  url: string;
  authHeaderName?: string;
  authSecret?: string;
  active?: boolean;
  includePdf?: boolean;
}

export interface TestWebhookPayload {
  eventType?: 1 | 2;
  url: string;
  authHeaderName?: string;
  authSecret?: string;
  documentId?: number;
}

async function downloadProtectedBlob(urlPath: string, filename: string): Promise<void> {
  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
  const headers: HeadersInit = {};
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  const response = await fetch(`${API_URL}${urlPath}`, { method: 'GET', headers });
  if (!response.ok) {
    const errorBody = await response.json().catch(() => null);
    const msg =
      errorBody && typeof errorBody === 'object' && 'message' in errorBody
        ? String((errorBody as { message?: unknown }).message ?? response.statusText)
        : response.statusText;
    throw new Error(msg || 'Error al descargar el archivo.');
  }
  const blob = await response.blob();
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(objectUrl);
}

export const electronicInvoicingService = {
  getConfig: (): Promise<ElectronicInvoiceConfigStatus> =>
    fetchAPI('/electronic-invoicing/config'),

  testConnection: (): Promise<{
    connected: boolean;
    environment: 'dev' | 'prod';
    userId: number | null;
    userName: string | null;
    companies: Array<{ id: number; razonSocial: string; nombreComercial?: string | null; rnc?: string | null }>;
    tokenExpiresAt: string | null;
  }> =>
    fetchAPI('/electronic-invoicing/test-connection', { method: 'POST' }),

  generateApiKey: (): Promise<{ apiKey: string; warning?: string }> =>
    fetchAPI('/electronic-invoicing/api-key', { method: 'POST' }),

  getCompany: (): Promise<ElectronicInvoiceCompanyInfo> =>
    fetchAPI('/electronic-invoicing/company'),

  getSequences: (pageIndex = 1, pageSize = 50): Promise<ElectronicInvoiceSequence[]> =>
    fetchAPI(`/electronic-invoicing/sequences?pageIndex=${pageIndex}&pageSize=${pageSize}`),

  listInvoices: (params?: {
    page?: number;
    limit?: number;
    ecfType?: string;
    status?: string;
    search?: string;
  }): Promise<{
    data: ElectronicInvoiceRecord[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> => {
    const sp = new URLSearchParams();
    if (params?.page) sp.set('page', String(params.page));
    if (params?.limit) sp.set('limit', String(params.limit));
    if (params?.ecfType) sp.set('ecfType', params.ecfType);
    if (params?.status) sp.set('status', params.status);
    if (params?.search) sp.set('search', params.search);
    return fetchAPI(`/electronic-invoicing/invoices?${sp.toString()}`);
  },

  findBySaleId: (saleId: string): Promise<ElectronicInvoiceRecord[]> =>
    fetchAPI(`/electronic-invoicing/sales/${saleId}/invoices`),

  emitForSale: (
    saleId: string,
    payload: EmitSaleEcfPayload,
  ): Promise<ElectronicInvoiceRecord> =>
    fetchAPI(`/electronic-invoicing/sales/${saleId}/emit`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  issueCreditNote: (
    saleId: string,
    payload: IssueCreditNotePayload,
  ): Promise<ElectronicInvoiceRecord> =>
    fetchAPI(`/electronic-invoicing/sales/${saleId}/credit-note`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  syncSaleStatus: (saleId: string): Promise<ElectronicInvoiceRecord> =>
    fetchAPI(`/electronic-invoicing/sales/${saleId}/sync-status`, {
      method: 'POST',
    }),

  syncInvoiceStatus: (id: string): Promise<ElectronicInvoiceRecord> =>
    fetchAPI(`/electronic-invoicing/invoices/${id}/sync-status`, {
      method: 'POST',
    }),

  downloadInvoicePdf: (id: string, ecfNumber: string, formato: 1 | 2 = 1): Promise<void> =>
    downloadProtectedBlob(
      `/electronic-invoicing/invoices/${id}/pdf?formato=${formato}`,
      `${ecfNumber || id}-fmt${formato}.pdf`,
    ),

  downloadSalePdf: (saleId: string, ecfNumber: string, formato: 1 | 2 = 1): Promise<void> =>
    downloadProtectedBlob(
      `/electronic-invoicing/sales/${saleId}/pdf?formato=${formato}`,
      `${ecfNumber || saleId}-fmt${formato}.pdf`,
    ),

  downloadInvoiceFile: (
    id: string,
    ecfNumber: string,
    format: 'xml1' | 'xml2' | 'json' = 'xml1',
  ): Promise<void> =>
    downloadProtectedBlob(
      `/electronic-invoicing/invoices/${id}/file?format=${format}`,
      `${ecfNumber || id}.${format === 'json' ? 'json' : 'xml'}`,
    ),

  getRemoteDocuments: (params?: {
    pageIndex?: number;
    pageSize?: number;
    tipoDeFuente?: '' | 'E' | 'R';
    ecf?: string;
    rncEmisor?: string;
  }): Promise<{
    data: HistratosRemoteDocument[] | null;
    paginationInfo?: {
      totalCount: number;
      pageNumber: number;
      pageSize: number;
      totalPages: number;
    };
  }> => {
    const sp = new URLSearchParams();
    if (params?.pageIndex) sp.set('pageIndex', String(params.pageIndex));
    if (params?.pageSize) sp.set('pageSize', String(params.pageSize));
    if (params?.tipoDeFuente) sp.set('tipoDeFuente', params.tipoDeFuente);
    if (params?.ecf) sp.set('ecf', params.ecf);
    if (params?.rncEmisor) sp.set('rncEmisor', params.rncEmisor);
    return fetchAPI(`/electronic-invoicing/documents?${sp.toString()}`);
  },

  getRemoteWebhooks: (): Promise<ElectronicInvoiceWebhookConfig[]> =>
    fetchAPI('/electronic-invoicing/webhooks'),

  configureWebhook: (payload: ConfigureWebhookPayload): Promise<unknown> =>
    fetchAPI('/electronic-invoicing/webhooks/configure', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  testWebhook: (payload: TestWebhookPayload): Promise<{
    success: boolean;
    responseStatusCode?: number | null;
    errorMessage?: string | null;
    durationMs?: number;
  }> =>
    fetchAPI('/electronic-invoicing/webhooks/test', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getWebhookLogs: (limit = 50): Promise<ElectronicInvoiceWebhookLog[]> =>
    fetchAPI(`/electronic-invoicing/webhook-logs?limit=${limit}`),
};
