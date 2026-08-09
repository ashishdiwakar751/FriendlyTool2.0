/**
 * PDF Digital Signature Verification - Types
 */

export interface VerifyPdfInputFile {
  originalname: string;
  buffer: Buffer;
  mimetype: string;
  size: number;
}

export type SignatureStatus =
  | 'VALID'
  | 'INVALID'
  | 'NOT_SIGNED'
  | 'MODIFIED_AFTER_SIGNING'
  | 'EXPIRED_CERTIFICATE'
  | 'CORRUPTED_SIGNATURE'
  | 'UNKNOWN_ISSUER';

export type TrustStatus =
  | 'TRUSTED'
  | 'UNTRUSTED'
  | 'SELF_SIGNED'
  | 'UNKNOWN';

export type IntegrityStatus =
  | 'INTACT'
  | 'COMPROMISED'
  | 'UNKNOWN';

export type ModificationStatus =
  | 'UNMODIFIED'
  | 'MODIFIED_AFTER_SIGNING'
  | 'FORM_FIELDS_UPDATED'
  | 'ANNOTATIONS_ADDED';

export type PkiProvider =
  | 'LOCAL_FILE'
  | 'X509'
  | 'PKCS12'
  | 'HSM'
  | 'AZURE_KEY_VAULT'
  | 'AWS_KMS'
  | 'GOOGLE_CLOUD_KMS';

export interface CertificateMetadata {
  subject: string;
  issuer: string;
  serialNumber: string;
  thumbprint: string;
  validFrom: string;
  validTo: string;
  isExpired: boolean;
  format: string;
  keyLength?: number;
  signatureAlgorithm?: string;
  pkiProvider?: PkiProvider;
}

export interface VerifiedSignatureDetail {
  signatureName: string;
  signerName: string;
  signatureStatus: SignatureStatus;
  trustStatus: TrustStatus;
  integrityStatus: IntegrityStatus;
  modificationStatus: ModificationStatus;
  signingTime: string;
  location?: string;
  reason?: string;
  contactInfo?: string;
  subFilter?: string;
  filter?: string;
  byteRange?: number[];
  certificate: CertificateMetadata;
  hashAlgorithm: string;
  hashIntegrity: boolean;
  hasBeenModified: boolean;
  warnings: string[];
}

export interface VerificationReport {
  isSigned: boolean;
  signatureCount: number;
  overallSignatureStatus: SignatureStatus;
  overallTrustStatus: TrustStatus;
  overallIntegrityStatus: IntegrityStatus;
  overallModificationStatus: ModificationStatus;
  signatures: VerifiedSignatureDetail[];
  warnings: string[];
}

export interface VerifyPdfOptions {
  userId?: string;
  ipAddress?: string;
  device?: string;
  browser?: string;
}

export interface VerifyValidationResult {
  isValid: boolean;
  errors: string[];
  pageCount?: number;
  fileSize?: number;
}

export interface VerifyPdfResult {
  jobId: string;
  filename: string;
  pageCount: number;
  fileSize: number;
  report: VerificationReport;
  certificateMetadata?: CertificateMetadata[];
  trustStatus: TrustStatus;
  integrityStatus: IntegrityStatus;
  warnings: string[];
  verificationTimestamp: string;
  processingTimeMs: number;
}
