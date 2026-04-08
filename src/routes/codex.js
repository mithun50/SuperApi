import { Router } from 'express';
import { runCli } from '../utils/cliRunner.js';

const router = Router();

/**
 * POST /codex
 * Body: { prompt, model?, stream? }
 */
router.post('/', (req, res) => {
  const { prompt, model, stream = true } = req.body;

  if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
    return res.status(400).json({ error: '"prompt" is required' });
  }

  const args = ['exec', prompt];
  if (model) args.push('-c', `model="${model}"`);

  runCli({ cmd: 'codex', args, res, stream, model: model || 'codex' });
});

export default router;
