import { Router } from 'express';
import { createMemoryMulter } from '../../file/utils/multer.util.js';
import { textToPdfController } from './text-to-pdf.controller.js';

const router = Router();
const upload = createMemoryMulter({ maxSizeBytes: 100 * 1024 * 1024 });

router.post(
  '/text-to-pdf',
  upload.fields([
    { name: 'file', maxCount: 1 },
    { name: 'files', maxCount: 1 },
  ]),
  textToPdfController.convertTextToPdf
);

export { router as textToPdfRouter };
export default router;
