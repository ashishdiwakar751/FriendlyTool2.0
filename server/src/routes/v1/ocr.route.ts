import { Router } from 'express';
import { pdfOcrRouter } from '../../modules/pdf/ocr/pdf-ocr/pdf-ocr.route.js';
import { imageOcrRouter } from '../../modules/pdf/ocr/image-ocr/image-ocr.route.js';
import { searchablePdfRouter } from '../../modules/pdf/ocr/searchable-pdf/searchable-pdf.route.js';

const ocrRouter = Router();

ocrRouter.use('/pdf-ocr', pdfOcrRouter);
ocrRouter.use('/pdf', pdfOcrRouter);
ocrRouter.use('/image-ocr', imageOcrRouter);
ocrRouter.use('/image', imageOcrRouter);
ocrRouter.use('/searchable-pdf', searchablePdfRouter);
ocrRouter.use('/searchable', searchablePdfRouter);

export { ocrRouter };
export default ocrRouter;

