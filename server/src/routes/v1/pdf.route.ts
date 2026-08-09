import { Router } from 'express';
import { mergeRouter } from '../../modules/pdf/merge/merge.route.js';
import { splitRouter } from '../../modules/pdf/split/split.route.js';
import { compressRouter } from '../../modules/pdf/compress/compress.route.js';
import { rotateRouter } from '../../modules/pdf/rotate/rotate.route.js';
import { watermarkRouter } from '../../modules/pdf/watermark/watermark.route.js';
import { extractRouter } from '../../modules/pdf/extract/extract.route.js';
import { deleteRouter } from '../../modules/pdf/delete/delete.route.js';
import { pdfToImageRouter } from '../../modules/pdf/pdf-to-image/pdf-to-image.route.js';
import { imageToPdfRouter } from '../../modules/pdf/image-to-pdf/image-to-pdf.route.js';
import { pdfToWordRouter } from '../../modules/pdf/pdf-to-word/pdf-to-word.route.js';
import { wordToPdfRouter } from '../../modules/pdf/word-to-pdf/word-to-pdf.route.js';
import { pdfToExcelRouter } from '../../modules/pdf/pdf-to-excel/pdf-to-excel.route.js';
import { pdfToPowerPointRouter } from '../../modules/pdf/pdf-to-powerpoint/pdf-to-powerpoint.route.js';
import { powerpointToPdfRouter } from '../../modules/pdf/powerpoint-to-pdf/powerpoint-to-pdf.route.js';
import { pdfToTextRouter } from '../../modules/pdf/pdf-to-text/pdf-to-text.route.js';
import { textToPdfRouter } from '../../modules/pdf/text-to-pdf/text-to-pdf.route.js';
import { pdfToHtmlRouter } from '../../modules/pdf/pdf-to-html/pdf-to-html.route.js';
import { htmlToPdfRouter } from '../../modules/pdf/html-to-pdf/html-to-pdf.route.js';
import { pdfToZipRouter } from '../../modules/pdf/pdf-to-zip/pdf-to-zip.route.js';
import { securityRouter } from './security.route.js';
import { ocrRouter } from './ocr.route.js';
import { aiRouter } from './ai.route.js';

const pdfRouter = Router();

// Core PDF Operations
pdfRouter.use('/', mergeRouter);
pdfRouter.use('/', splitRouter);
pdfRouter.use('/', compressRouter);
pdfRouter.use('/', rotateRouter);
pdfRouter.use('/', watermarkRouter);
pdfRouter.use('/', extractRouter);
pdfRouter.use('/', deleteRouter);
pdfRouter.use('/', pdfToImageRouter);
pdfRouter.use('/', imageToPdfRouter);
pdfRouter.use('/', pdfToWordRouter);
pdfRouter.use('/', wordToPdfRouter);
pdfRouter.use('/', pdfToExcelRouter);
pdfRouter.use('/', pdfToPowerPointRouter);
pdfRouter.use('/', powerpointToPdfRouter);
pdfRouter.use('/', pdfToTextRouter);
pdfRouter.use('/', textToPdfRouter);
pdfRouter.use('/', pdfToHtmlRouter);
pdfRouter.use('/', htmlToPdfRouter);
pdfRouter.use('/', pdfToZipRouter);

// PDF Sub-modules
pdfRouter.use('/security', securityRouter);
pdfRouter.use('/ocr', ocrRouter);
pdfRouter.use('/ai', aiRouter);

export { pdfRouter };
export default pdfRouter;
