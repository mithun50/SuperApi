import { Router } from 'express';
import { runCli } from '../utils/cliRunner.js';

const router = Router();

/**
 * POST /qwen
 * Body: { prompt, model?, stream?, system_prompt? }
 */
router.post('/', (req, res) => {
  const { prompt, model, stream = true, system_prompt } = req.body;

  if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
    return res.status(400).json({ error: '"prompt" is required' });
  }

  const args = [prompt];
  if (model) args.push('-m', model);
  if (system_prompt) args.push('--system-prompt', system_prompt);

  runCli({ cmd: 'qwen', args, res, stream, model: model || 'qwen' });
});

export default router;
