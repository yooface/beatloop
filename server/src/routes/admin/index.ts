import { Router } from 'express';
import { adminAuth } from '../../middleware/admin-auth';
import stylesRouter from './styles.route';
import styleInstrumentsRouter from './style-instruments.route';
import drumsRouter from './drums.route';
import promptsRouter from './prompts.route';
import oneShotsRouter from './one-shots.route';
import modelsRouter from './models.route';

const router = Router();

// All admin routes require auth
router.use(adminAuth);

router.use('/styles', stylesRouter);
router.use('/styles', styleInstrumentsRouter);
router.use('/drums', drumsRouter);
router.use('/prompts', promptsRouter);
router.use('/one-shots', oneShotsRouter);
router.use('/models', modelsRouter);

export default router;
