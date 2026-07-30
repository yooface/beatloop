import { Router } from 'express';
import stylesRouter from './styles.route';
import styleInstrumentsRouter from './style-instruments.route';
import drumsRouter from './drums.route';
import promptsRouter from './prompts.route';
import oneShotsRouter from './one-shots.route';
import modelsRouter from './models.route';
import translateRouter from './translate.route';
import midiReferencesRouter from './midi-references.route';
import drumMidiKitsRouter from './drum-midi-kits.route';

const router = Router();

// 桌面版本地模式：这些配置只由同一台设备上的应用访问，不再使用后台密钥鉴权。

router.use('/styles', stylesRouter);
router.use('/styles', styleInstrumentsRouter);
router.use('/drums', drumsRouter);
router.use('/prompts', promptsRouter);
router.use('/one-shots', oneShotsRouter);
router.use('/models', modelsRouter);
router.use('/translate', translateRouter);
router.use('/midi-references', midiReferencesRouter);
router.use('/drum-midi-kits', drumMidiKitsRouter);

export default router;
