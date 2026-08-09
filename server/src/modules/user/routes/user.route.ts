import { Router } from 'express';
import { authenticate } from '../../auth/middlewares/auth.middleware.js';
import { userController } from '../controller/user.controller.js';

const router = Router();

router.use(authenticate);

router.patch('/profile', userController.updateProfile);
router.get('/preferences', userController.getPreferences);
router.patch('/preferences', userController.updatePreferences);
router.post('/avatar', userController.updateAvatar);
router.delete('/account', userController.deleteAccount);

export default router;
