export const swaggerDocument = {
  openapi: '3.0.3',
  info: {
    title: 'FriendlyTool API',
    version: '1.0.0',
    description: 'Production-ready REST API for FriendlyTool PDF processing, security, OCR, AI document tools, file management, and authentication.',
    contact: {
      name: 'FriendlyTool Support',
      email: 'support@friendlytool.com',
    },
  },
  servers: [
    {
      url: '/api/v1',
      description: 'API Version 1 Base Endpoint',
    },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
  },
  paths: {
    '/health': {
      get: {
        summary: 'Health Check Status',
        tags: ['Health'],
        responses: {
          '200': { description: 'Server and Database Healthy' },
          '503': { description: 'Database Disconnected' },
        },
      },
    },
    '/health/ready': {
      get: {
        summary: 'Readiness Probe',
        tags: ['Health'],
        responses: {
          '200': { description: 'Server Ready' },
          '503': { description: 'Server Not Ready' },
        },
      },
    },
    '/health/live': {
      get: {
        summary: 'Liveness Probe',
        tags: ['Health'],
        responses: {
          '200': { description: 'Server Live' },
        },
      },
    },
    '/auth/register': {
      post: {
        summary: 'User Registration',
        tags: ['Authentication'],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'password', 'firstName', 'lastName'],
                properties: {
                  email: { type: 'string', format: 'email' },
                  password: { type: 'string', minLength: 8 },
                  firstName: { type: 'string' },
                  lastName: { type: 'string' },
                },
              },
            },
          },
        },
        responses: {
          '201': { description: 'User Registered Successfully' },
          '400': { description: 'Validation Error' },
        },
      },
    },
    '/auth/login': {
      post: {
        summary: 'User Login',
        tags: ['Authentication'],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'password'],
                properties: {
                  email: { type: 'string', format: 'email' },
                  password: { type: 'string' },
                },
              },
            },
          },
        },
        responses: {
          '200': { description: 'User Logged In Successfully' },
          '401': { description: 'Invalid Credentials' },
        },
      },
    },
    '/files/upload': {
      post: {
        summary: 'Single File Upload',
        tags: ['Files'],
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'multipart/form-data': {
              schema: {
                type: 'object',
                properties: {
                  file: { type: 'string', format: 'binary' },
                },
              },
            },
          },
        },
        responses: {
          '200': { description: 'File Uploaded Successfully' },
        },
      },
    },
    '/pdf/merge': {
      post: {
        summary: 'Merge Multiple PDFs',
        tags: ['PDF Tools'],
        requestBody: {
          required: true,
          content: {
            'multipart/form-data': {
              schema: {
                type: 'object',
                properties: {
                  files: { type: 'array', items: { type: 'string', format: 'binary' } },
                },
              },
            },
          },
        },
        responses: {
          '200': { description: 'PDFs Merged Successfully' },
        },
      },
    },
    '/pdf/split': {
      post: {
        summary: 'Split PDF Document',
        tags: ['PDF Tools'],
        responses: { '200': { description: 'PDF Split Successfully' } },
      },
    },
    '/pdf/compress': {
      post: {
        summary: 'Compress PDF File',
        tags: ['PDF Tools'],
        responses: { '200': { description: 'PDF Compressed Successfully' } },
      },
    },
    '/pdf/rotate': {
      post: {
        summary: 'Rotate PDF Pages',
        tags: ['PDF Tools'],
        responses: { '200': { description: 'PDF Rotated Successfully' } },
      },
    },
    '/pdf/watermark': {
      post: {
        summary: 'Add Watermark to PDF',
        tags: ['PDF Tools'],
        responses: { '200': { description: 'Watermark Applied Successfully' } },
      },
    },
    '/pdf/extract': {
      post: {
        summary: 'Extract Pages from PDF',
        tags: ['PDF Tools'],
        responses: { '200': { description: 'Pages Extracted Successfully' } },
      },
    },
    '/pdf/delete': {
      post: {
        summary: 'Delete Pages from PDF',
        tags: ['PDF Tools'],
        responses: { '200': { description: 'Pages Deleted Successfully' } },
      },
    },
    '/pdf/pdf-to-image': {
      post: {
        summary: 'Convert PDF to Images',
        tags: ['PDF Tools'],
        responses: { '200': { description: 'Converted PDF to Images' } },
      },
    },
    '/pdf/image-to-pdf': {
      post: {
        summary: 'Convert Images to PDF',
        tags: ['PDF Tools'],
        responses: { '200': { description: 'Converted Images to PDF' } },
      },
    },
    '/pdf/pdf-to-word': {
      post: {
        summary: 'Convert PDF to DOCX',
        tags: ['PDF Tools'],
        responses: { '200': { description: 'Converted PDF to Word' } },
      },
    },
    '/pdf/word-to-pdf': {
      post: {
        summary: 'Convert DOCX to PDF',
        tags: ['PDF Tools'],
        responses: { '200': { description: 'Converted Word to PDF' } },
      },
    },
    '/pdf/pdf-to-excel': {
      post: {
        summary: 'Convert PDF to Excel',
        tags: ['PDF Tools'],
        responses: { '200': { description: 'Converted PDF to Excel' } },
      },
    },
    '/pdf/pdf-to-powerpoint': {
      post: {
        summary: 'Convert PDF to PowerPoint',
        tags: ['PDF Tools'],
        responses: { '200': { description: 'Converted PDF to PowerPoint' } },
      },
    },
    '/pdf/powerpoint-to-pdf': {
      post: {
        summary: 'Convert PowerPoint to PDF',
        tags: ['PDF Tools'],
        responses: { '200': { description: 'Converted PowerPoint to PDF' } },
      },
    },
    '/pdf/security/lock': {
      post: {
        summary: 'Encrypt and Lock PDF',
        tags: ['PDF Security'],
        responses: { '200': { description: 'PDF Encrypted Successfully' } },
      },
    },
    '/pdf/security/unlock': {
      post: {
        summary: 'Unlock PDF Document',
        tags: ['PDF Security'],
        responses: { '200': { description: 'PDF Unlocked Successfully' } },
      },
    },
    '/pdf/security/sign': {
      post: {
        summary: 'Digitally Sign PDF',
        tags: ['PDF Security'],
        responses: { '200': { description: 'PDF Signed Successfully' } },
      },
    },
    '/pdf/security/verify': {
      post: {
        summary: 'Verify Digital Signature',
        tags: ['PDF Security'],
        responses: { '200': { description: 'Signature Verified Successfully' } },
      },
    },
    '/pdf/security/redact': {
      post: {
        summary: 'Redact Sensitive Info in PDF',
        tags: ['PDF Security'],
        responses: { '200': { description: 'PDF Redacted Successfully' } },
      },
    },
    '/pdf/ocr/pdf-ocr': {
      post: {
        summary: 'Perform OCR on PDF',
        tags: ['PDF OCR'],
        responses: { '200': { description: 'PDF OCR Processed Successfully' } },
      },
    },
    '/pdf/ocr/image-ocr': {
      post: {
        summary: 'Perform OCR on Images',
        tags: ['PDF OCR'],
        responses: { '200': { description: 'Image OCR Processed Successfully' } },
      },
    },
    '/pdf/ocr/searchable-pdf': {
      post: {
        summary: 'Create Searchable PDF via OCR',
        tags: ['PDF OCR'],
        responses: { '200': { description: 'Searchable PDF Created' } },
      },
    },
    '/pdf/ai/summarize': {
      post: {
        summary: 'AI Summarize Document',
        tags: ['PDF AI'],
        responses: { '200': { description: 'Document Summarized Successfully' } },
      },
    },
    '/pdf/ai/translate': {
      post: {
        summary: 'AI Translate Document',
        tags: ['PDF AI'],
        responses: { '200': { description: 'Document Translated Successfully' } },
      },
    },
    '/pdf/ai/chat': {
      post: {
        summary: 'AI Chat with Document',
        tags: ['PDF AI'],
        responses: { '200': { description: 'Chat Query Answered' } },
      },
    },
    '/pdf/ai/explain': {
      post: {
        summary: 'AI Explain Document Concept',
        tags: ['PDF AI'],
        responses: { '200': { description: 'Explanation Generated' } },
      },
    },
    '/pdf/ai/notes': {
      post: {
        summary: 'AI Generate Study Notes',
        tags: ['PDF AI'],
        responses: { '200': { description: 'Notes Generated Successfully' } },
      },
    },
    '/pdf/ai/quiz': {
      post: {
        summary: 'AI Generate Quiz',
        tags: ['PDF AI'],
        responses: { '200': { description: 'Quiz Generated Successfully' } },
      },
    },
    '/history': {
      get: {
        summary: 'Get User Operation History',
        tags: ['History'],
        security: [{ bearerAuth: [] }],
        responses: { '200': { description: 'History Fetched Successfully' } },
      },
    },
    '/download/{fileId}': {
      get: {
        summary: 'Download Processed File',
        tags: ['Download'],
        parameters: [
          { name: 'fileId', in: 'path', required: true, schema: { type: 'string' } },
        ],
        responses: { '200': { description: 'File Binary Stream' } },
      },
    },
  },
};
