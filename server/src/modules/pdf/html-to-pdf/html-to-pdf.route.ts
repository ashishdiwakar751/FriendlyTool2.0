import { Router } from 'express';
import { createMemoryMulter } from '../../file/utils/multer.util.js';
import { htmlToPdfController } from './html-to-pdf.controller.js';

const router = Router();
const upload = createMemoryMulter({ maxSizeBytes: 100 * 1024 * 1024 });

router.post(
  '/html-to-pdf',
  upload.fields([
    { name: 'file', maxCount: 1 },
    { name: 'files', maxCount: 1 },
  ]),
  htmlToPdfController.convertHtmlToPdf
);

export { router as htmlToPdfRouter };
export default router;
