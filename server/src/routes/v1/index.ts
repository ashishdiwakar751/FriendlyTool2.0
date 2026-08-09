import { Router } from 'express';
import { authRouter } from './auth.route.js';
import { filesRouter } from './files.route.js';
import { pdfRouter } from './pdf.route.js';
import { imageRouter } from './image.route.js';
import { aiRouter } from './ai.route.js';
import { ocrRouter } from './ocr.route.js';
import { adminRouter } from './admin.route.js';
import { billingRouter } from './billing.route.js';
import { notificationRouter } from './notification.route.js';
import { securityRouter } from './security.route.js';
import { historyRouter } from '../../modules/history/routes/history.route.js';
import { downloadRouter } from '../../modules/file/routes/download.route.js';
import userRouter from '../../modules/user/routes/user.route.js';

const v1Router = Router();

v1Router.use('/auth', authRouter);
v1Router.use('/users', userRouter);
v1Router.use('/files', filesRouter);
v1Router.use('/pdf', pdfRouter);
v1Router.use('/image', imageRouter);
v1Router.use('/ai', aiRouter);
v1Router.use('/ocr', ocrRouter);
v1Router.use('/admin', adminRouter);
v1Router.use('/billing', billingRouter);
v1Router.use('/notification', notificationRouter);
v1Router.use('/security', securityRouter);
v1Router.use('/history', historyRouter);
v1Router.use('/download', downloadRouter);
v1Router.use('/execution/download', downloadRouter);
v1Router.use('/files/download', downloadRouter);

export { v1Router };
export default v1Router;
