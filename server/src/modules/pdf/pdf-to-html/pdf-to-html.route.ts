import { Router } from 'express';
import { createMemoryMulter } from '../../file/utils/multer.util.js';
import { pdfToHtmlController } from './pdf-to-html.controller.js';

const router = Router();
const upload = createMemoryMulter({ maxSizeBytes: 100 * 1024 * 1024 });

router.post(
  '/pdf-to-html',
  upload.fields([
    { name: 'file', maxCount: 1 },
    { name: 'files', maxCount: 1 },
  ]),
  pdfToHtmlController.convertPdfToHtml
);

export { router as pdfToHtmlRouter };
export default router;
