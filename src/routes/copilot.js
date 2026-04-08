import { Router } from 'express';
import { runCli } from '../utils/cliRunner.js';

const router = Router();

/**
 * POST /copilot
 * Body: { prompt, stream? }
 */
router.post('/', (req, res) => {
  const { prompt, stream = true } = req.body;

  if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
    return res.status(400).json({ error: '"prompt" is required' });
  }

  const args = ['-p', prompt, '--allow-all-tools'];

  runCli({ cmd: 'copilot', args, res, stream, model: 'copilot' });
});

export default router;
