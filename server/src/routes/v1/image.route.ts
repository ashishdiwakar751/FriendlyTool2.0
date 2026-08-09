import { Router } from 'express';
import { optionalAuthenticate } from '../../modules/auth/middlewares/auth.middleware.js';
import watermarkImageRouter from '../../modules/image/watermark/watermark.route.js';
import upscaleImageRouter from '../../modules/image/upscale/upscale.route.js';
import rotateImageRouter from '../../modules/image/rotate/rotate.route.js';
import resizeImageRouter from '../../modules/image/resize/resize.route.js';
import ocrImageRouter from '../../modules/image/ocr/image-ocr.route.js';
import cropImageRouter from '../../modules/image/crop/crop.route.js';
import convertImageRouter from '../../modules/image/convert/convert.route.js';
import compressImageRouter from '../../modules/image/compress/compress.route.js';
import bgRemoveRouter from '../../modules/image/background-remove/background-remove.route.js';
import bgChangeRouter from '../../modules/image/background-change/background-change.route.js';

const imageRouter = Router();

imageRouter.use(optionalAuthenticate);
imageRouter.use(watermarkImageRouter);
imageRouter.use(upscaleImageRouter);
imageRouter.use(rotateImageRouter);
imageRouter.use(resizeImageRouter);
imageRouter.use(ocrImageRouter);
imageRouter.use(cropImageRouter);
imageRouter.use(convertImageRouter);
imageRouter.use(compressImageRouter);
imageRouter.use(bgRemoveRouter);
imageRouter.use(bgChangeRouter);

export { imageRouter };
export default imageRouter;
