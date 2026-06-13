import { Router } from 'express';
import { adminAuth } from '../../middleware/admin-auth';
import stylesRouter from './styles.route';
import styleInstrumentsRouter from './style-instruments.route';
import drumsRouter from './drums.route';
import promptsRouter from './prompts.route';
import oneShotsRouter from './one-shots.route';
import modelsRouter from './models.route';
import usersRouter from './users.route';
import historyRouter from './history.route';
import translateRouter from './translate.route';
import midiReferencesRouter from './midi-references.route';
import drumMidiKitsRouter from './drum-midi-kits.route';
import settingsRouter from './settings.route';
import dashboardRouter from './dashboard.route';

const router = Router();

// All admin routes require auth
router.use(adminAuth);

router.use('/dashboard', dashboardRouter);
router.use('/styles', stylesRouter);
router.use('/styles', styleInstrumentsRouter);
router.use('/drums', drumsRouter);
router.use('/prompts', promptsRouter);
router.use('/one-shots', oneShotsRouter);
router.use('/models', modelsRouter);
router.use('/users', usersRouter);
router.use('/history', historyRouter);
router.use('/translate', translateRouter);
router.use('/midi-references', midiReferencesRouter);
router.use('/drum-midi-kits', drumMidiKitsRouter);
router.use('/settings', settingsRouter);

export default router;
