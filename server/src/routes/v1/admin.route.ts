import { Router } from 'express';
import usersAdminRouter from '../../modules/admin/users/users.route.js';
import toolAnalyticsRouter from '../../modules/admin/tool-analytics/tool-analytics.route.js';
import settingsRouter from '../../modules/admin/settings/settings.route.js';
import logsRouter from '../../modules/admin/logs/logs.route.js';
import fileAnalyticsRouter from '../../modules/admin/file-analytics/file-analytics.route.js';
import feedbackRouter from '../../modules/admin/feedback/feedback.route.js';
import dashboardRouter from '../../modules/admin/dashboard/dashboard.route.js';

const adminRouter = Router();

adminRouter.use('/users', usersAdminRouter);
adminRouter.use('/tool-analytics', toolAnalyticsRouter);
adminRouter.use('/settings', settingsRouter);
adminRouter.use('/logs', logsRouter);
adminRouter.use('/file-analytics', fileAnalyticsRouter);
adminRouter.use('/feedback', feedbackRouter);
adminRouter.use('/dashboard', dashboardRouter);

export { adminRouter };
export default adminRouter;
