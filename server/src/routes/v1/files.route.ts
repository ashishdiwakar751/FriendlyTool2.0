import { Router } from 'express';
import { uploadRouter } from '../../modules/file/routes/upload.route.js';

const filesRouter = Router();

filesRouter.use('/', uploadRouter);

export { filesRouter };
export default filesRouter;
