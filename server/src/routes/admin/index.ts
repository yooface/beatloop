import { Router } from 'express';
import { adminAuth } from '../../middleware/admin-auth';
import stylesRouter from './styles.route';
import drumsRouter from './drums.route';
import promptsRouter from './prompts.route';
import kitsRouter from './kits.route';

const router = Router();

// All admin routes require auth
router.use(adminAuth);

router.use('/styles', stylesRouter);
router.use('/drums', drumsRouter);
router.use('/prompts', promptsRouter);
router.use('/kits', kitsRouter);

export default router;
