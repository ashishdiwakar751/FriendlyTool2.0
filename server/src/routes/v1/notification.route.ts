import { Router } from 'express';
import pushRouter from '../../modules/notification/push/push.route.js';
import inAppRouter from '../../modules/notification/in-app/in-app.route.js';
import emailRouter from '../../modules/notification/email/email.route.js';

const notificationRouter = Router();

notificationRouter.use('/push', pushRouter);
notificationRouter.use('/in-app', inAppRouter);
notificationRouter.use('/email', emailRouter);

export { notificationRouter };
export default notificationRouter;
