import { Router } from 'express';
import { createMemoryMulter } from '../../file/utils/multer.util.js';
import { pdfToZipController } from './pdf-to-zip.controller.js';

const router = Router();
const upload = createMemoryMulter({ maxSizeBytes: 100 * 1024 * 1024 });

router.post(
  '/pdf-to-zip',
  upload.array('files', 100),
  pdfToZipController.bundlePdfsToZip
);

export { router as pdfToZipRouter };
export default router;
