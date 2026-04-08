import { Router } from 'express';
import { runCli } from '../utils/cliRunner.js';

const router = Router();

/**
 * POST /gemini
 * Body: { prompt, model?, stream? }
 */
router.post('/', (req, res) => {
  const { prompt, model, stream = true } = req.body;

  if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
    return res.status(400).json({ error: '"prompt" is required' });
  }

  const args = ['-p', prompt, '-y'];
  if (model) args.push('-m', model);

  runCli({ cmd: 'gemini', args, res, stream, model: model || 'gemini' });
});

export default router;
