import { Router } from 'express';
import { downloadFileById, downloadFileByToken } from '../controller/download.controller.js';
import { optionalAuthenticate } from '../../auth/middlewares/auth.middleware.js';

const router = Router();

/**
 * @route   GET /api/v1/download/:fileId
 * @desc    Download processed or stored file by File ID
 * @access  Public / Authenticated
 */
router.get('/', optionalAuthenticate, (req, res, next) => {
  if (req.query.token) {
    return downloadFileByToken(req, res, next);
  }
  if (req.query.fileId || req.query.id) {
    return downloadFileById(req, res, next);
  }
  next();
});

router.get('/:fileId', optionalAuthenticate, downloadFileById);
router.get('/token/:token', downloadFileByToken);

export { router as downloadRouter };
export default router;
