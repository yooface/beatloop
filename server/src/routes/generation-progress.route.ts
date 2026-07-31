import { Router } from 'express';
import { generationProgressService, readGenerationRequestId } from '../services/generation-progress.service';

const router = Router();

router.get('/:requestId', (req, res) => {
  const requestId = readGenerationRequestId(req.params.requestId);
  const progress = requestId ? generationProgressService.get(requestId) : null;
  if (!progress) {
    res.status(404).json({ error: 'Generation progress not found' });
    return;
  }

  res.json({
    ...progress,
    elapsedMs: Math.max(0, Date.now() - progress.startedAt),
  });
});

export default router;
