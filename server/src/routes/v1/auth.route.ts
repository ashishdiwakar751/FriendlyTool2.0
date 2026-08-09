import { Router } from 'express';
import registerRouter from '../../modules/auth/routes/register.route.js';
import loginRouter from '../../modules/auth/routes/login.route.js';
import refreshRouter from '../../modules/auth/routes/refresh.route.js';
import logoutRouter from '../../modules/auth/routes/logout.route.js';
import emailVerificationRouter from '../../modules/auth/routes/email-verification.route.js';
import forgotPasswordRouter from '../../modules/auth/routes/forgot-password.route.js';
import resetPasswordRouter from '../../modules/auth/routes/reset-password.route.js';
import googleLoginRouter from '../../modules/auth/routes/google-login.route.js';
import googleCallbackRouter from '../../modules/auth/routes/google-callback.route.js';
import meRouter from '../../modules/auth/routes/me.route.js';

const authRouter = Router();

authRouter.use('/', registerRouter);
authRouter.use('/', loginRouter);
authRouter.use('/', refreshRouter);
authRouter.use('/', logoutRouter);
authRouter.use('/', emailVerificationRouter);
authRouter.use('/', forgotPasswordRouter);
authRouter.use('/', resetPasswordRouter);
authRouter.use('/', googleLoginRouter);
authRouter.use('/', googleCallbackRouter);
authRouter.use('/', meRouter);

export { authRouter };
export default authRouter;
