export type ElectronicInvoiceStatus =
  | 'RESERVED'
  | 'PENDING'
  | 'ACCEPTED'
  | 'CONDITIONAL_ACCEPTED'
  | 'REJECTED'
  | 'FAILED'
  | 'ERROR'
  | 'SIGN_FAILED';

export interface ElectronicInvoiceConfigStatus {
  enabled: boolean;
  configured: boolean;
  environment: 'dev' | 'prod';
  baseUrlHost: string;
  hasUsername: boolean;
  hasPassword: boolean;
  hasApiKey: boolean;
  hasWebhookSecret: boolean;
  empresaId: number | null;
  rnc: string;
  cachedCompanies: Array<{
    id: number;
    razonSocial: string;
    nombreComercial?: string | null;
    rnc?: string | null;
  }>;
}

export interface ElectronicInvoiceSequence {
  id: number;
  idEmpresa?: number;
  idTipoEcf: number;
  codigoTipoEcf: string;
  nombreTipoEcf?: string;
  inicioSecuencia: number;
  finSecuencia: number;
  secuenciaActual: number;
  fechaExpiracion?: string | null;
  bloqueado?: boolean;
}

export interface ElectronicInvoiceCompanyInfo {
  id?: number;
  idEmpresa?: number;
  razonSocial?: string;
  nombreComercial?: string;
  rnc?: string;
  direccion?: string;
  telefono?: string;
  certificado?: {
    tienePrivateKey?: boolean;
    fechaExpira?: string | null;
    serialNumber?: string | null;
    subject?: string | null;
  } | null;
}

export interface ElectronicInvoiceRecord {
  id: string;
  saleId: string | null;
  relatedInvoiceId: string | null;
  environment: string;
  companyId: number | null;
  issuerRnc: string;
  ecfType: string;
  ecfNumber: string;
  sequenceExpiresAt: string | null;
  buyerTaxId: string | null;
  buyerName: string | null;
  currency: string;
  subtotalAmount: number;
  discountAmount: number;
  taxAmount: number;
  totalAmount: number;
  status: ElectronicInvoiceStatus;
  dgiiStatusCode: number | null;
  dgiiStatusName: string | null;
  statusMessage: string | null;
  securityCode: string | null;
  signedAt: string | null;
  qrUrl: string | null;
  histratosDocumentId: number | null;
  trackingNumber: string | null;
  sequenceUsed: boolean | null;
  modifiedEcfNumber: string | null;
  modifiedEcfDate: string | null;
  modificationReasonId: number | null;
  modificationReasonDesc: string | null;
  creditNoteIndicator: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface ElectronicInvoiceWebhookConfig {
  id?: number;
  idEmpresa?: number;
  rnc?: string;
  tipoEvento?: number;
  url?: string;
  authHeaderName?: string;
  hasSecret?: boolean;
  activo?: boolean;
  incluirPdf?: boolean;
}

export interface ElectronicInvoiceWebhookLog {
  id: string;
  dedupKey: string;
  eventType: string;
  rnc: string | null;
  ecfNumber: string | null;
  histratosDocumentId: number | null;
  status: string | null;
  sequenceUsed: boolean | null;
  payload: Record<string, unknown>;
  processed: boolean;
  processingError: string | null;
  createdAt: string;
}

export interface HistratosRemoteDocument {
  idDocumento: number;
  ecf: string;
  codigoTipoEcf?: string;
  tipoEcf?: string;
  rncEmisor?: string;
  rncComprador?: string;
  nombreComprador?: string;
  fechaEmision?: string;
  fechaFirma?: string;
  montoTotal?: number;
  montoItbis?: number;
  statusName?: string;
  tipoDeFuente?: string;
}
