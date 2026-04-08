import { Router } from 'express';
import { runCli } from '../utils/cliRunner.js';

const router = Router();

const SUPPORTED_MODELS = ['gemini', 'qwen', 'codex', 'copilot'];

/**
 * POST /chat
 * Body: { prompt, model (gemini|qwen|codex|copilot), stream?, system_prompt?, model_override? }
 *
 * "model" selects which CLI to use.
 * "model_override" (optional) passes a specific model name to the CLI itself (e.g. "gemini-2.5-flash").
 */
router.post('/', (req, res) => {
  const { prompt, model, stream = true, system_prompt, model_override } = req.body;

  if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
    return res.status(400).json({ error: '"prompt" is required' });
  }

  if (!model || !SUPPORTED_MODELS.includes(model)) {
    return res.status(400).json({
      error: `"model" is required and must be one of: ${SUPPORTED_MODELS.join(', ')}`,
    });
  }

  switch (model) {
    case 'gemini': {
      const args = ['-p', prompt, '-y'];
      if (model_override) args.push('-m', model_override);
      return runCli({ cmd: 'gemini', args, res, stream, model: model_override || 'gemini' });
    }
    case 'qwen': {
      const args = [prompt];
      if (model_override) args.push('-m', model_override);
      if (system_prompt) args.push('--system-prompt', system_prompt);
      return runCli({ cmd: 'qwen', args, res, stream, model: model_override || 'qwen' });
    }
    case 'codex': {
      const args = ['exec', prompt];
      if (model_override) args.push('-c', `model="${model_override}"`);
      return runCli({ cmd: 'codex', args, res, stream, model: model_override || 'codex' });
    }
    case 'copilot': {
      const args = ['-p', prompt, '--allow-all-tools'];
      return runCli({ cmd: 'copilot', args, res, stream, model: 'copilot' });
    }
  }
});

export default router;
