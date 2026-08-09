import { Router } from 'express';
import { lockRouter } from '../../modules/pdf/security/lock/lock.route.js';
import { unlockRouter } from '../../modules/pdf/security/unlock/unlock.route.js';
import { signRouter } from '../../modules/pdf/security/sign/sign.route.js';
import { verifyRouter } from '../../modules/pdf/security/verify/verify.route.js';
import { redactRouter } from '../../modules/pdf/security/redact/redact.route.js';

const securityRouter = Router();

securityRouter.use('/', lockRouter);
securityRouter.use('/', unlockRouter);
securityRouter.use('/', signRouter);
securityRouter.use('/', verifyRouter);
securityRouter.use('/', redactRouter);

export { securityRouter };
export default securityRouter;
