/**
 * PDF Digital Signature - Types
 */

export type SignatureType = 'visible' | 'invisible';

export type CertificateFormat =
  | 'PKCS12'
  | 'P12'
  | 'PFX'
  | 'HSM'
  | 'AZURE_KEY_VAULT'
  | 'AWS_KMS'
  | 'GCP_KMS';

export type PKIProviderType =
  | 'LOCAL_FILE'
  | 'HSM'
  | 'AZURE_KEY_VAULT'
  | 'AWS_KMS'
  | 'GCP_KMS';

export interface VisibleSignatureOptions {
  page?: number;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  signerName?: string;
  signingDate?: Date | string;
  reason?: string;
  location?: string;
  contactInfo?: string;
}

export interface CertificateInputFile {
  originalname: string;
  buffer: Buffer;
  mimetype?: string;
  size?: number;
}

export interface SignPdfInputFile {
  originalname: string;
  buffer: Buffer;
  mimetype?: string;
  size?: number;
}

export interface SignPdfOptions {
  certificatePassword?: string;
  visible?: boolean;
  page?: number;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  reason?: string;
  location?: string;
  contact?: string;
  signerName?: string;
  pkiProvider?: PKIProviderType;
  customFilename?: string;
  userId?: string;
  ipAddress?: string;
  device?: string;
  browser?: string;
}

export interface SafeCertificateMetadata {
  subject?: string;
  issuer?: string;
  validFrom?: string;
  validTo?: string;
  serialNumber?: string;
  fingerprint?: string;
  format: string;
  isExpired?: boolean;
}

export interface SignatureMetadata {
  signatureType: SignatureType;
  signerName?: string;
  signingTime: string;
  reason?: string;
  location?: string;
  contactInfo?: string;
  page?: number;
  position?: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  certificate: SafeCertificateMetadata;
  hashAlgorithm: string;
  pkiProvider: PKIProviderType;
}

export interface SignValidationResult {
  isValid: boolean;
  errors: string[];
  detectedCertFormat?: string;
  certMetadata?: SafeCertificateMetadata;
}

export interface SignPdfResult {
  jobId: string;
  fileId: string;
  filename: string;
  signatureMetadata: SignatureMetadata;
  certificateInfo: SafeCertificateMetadata;
  signingTimestamp: string;
  downloadUrl: string;
  downloadToken: string;
  processingTimeMs: number;
}
