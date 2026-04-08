import { spawn } from 'child_process';

/**
 * Run a CLI command and either stream output via SSE or return the full output.
 *
 * @param {object} opts
 * @param {string}   opts.cmd      - The executable to run (e.g. "gemini")
 * @param {string[]} opts.args     - Arguments to pass to the executable
 * @param {object}   opts.res      - Express response object
 * @param {boolean}  opts.stream   - true = SSE, false = buffered JSON
 * @param {string}   opts.model    - Model name label included in JSON response
 */
export function runCli({ cmd, args, res, stream, model }) {
  if (stream) {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();
  }

  const proc = spawn(cmd, args, {
    env: { ...process.env },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  const stdoutChunks = [];
  const stderrChunks = [];

  proc.stdout.on('data', (data) => {
    const text = data.toString();
    if (stream) {
      res.write(`data: ${JSON.stringify({ text })}\n\n`);
    } else {
      stdoutChunks.push(text);
    }
  });

  proc.stderr.on('data', (data) => {
    const text = data.toString();
    if (stream) {
      // Only forward stderr that looks meaningful (not startup noise)
      if (isMeaningfulStderr(text)) {
        res.write(`data: ${JSON.stringify({ error: text })}\n\n`);
      }
    } else {
      stderrChunks.push(text);
    }
  });

  proc.on('close', (code) => {
    if (stream) {
      res.write('data: [DONE]\n\n');
      res.end();
    } else {
      const output = stdoutChunks.join('').trim();
      const stderr  = stderrChunks.join('').trim();

      if (code !== 0 && !output) {
        return res.status(500).json({ error: `CLI exited with code ${code}`, details: stderr || undefined });
      }

      const body = { model, response: output || stderr };
      if (stderr) body.warnings = stderr;
      res.json(body);
    }
  });

  proc.on('error', (err) => {
    if (stream) {
      res.write(`data: ${JSON.stringify({ error: err.message })}\n\n`);
      res.write('data: [DONE]\n\n');
      res.end();
    } else {
      res.status(500).json({ error: err.message });
    }
  });

  // Clean up if client disconnects
  res.on('close', () => {
    proc.kill('SIGTERM');
  });
}

/**
 * Filter out common CLI startup noise from stderr so it doesn't flood SSE clients.
 */
function isMeaningfulStderr(text) {
  const noise = [
    'KeychainInitialization',
    'Cannot find module',
    'Loaded cached credentials',
    'YOLO mode',
    'Require stack',
    'FileKeychain',
    'keytar',
    'Attempt',
    'Retrying with backoff',
  ];
  return !noise.some((n) => text.includes(n));
}

