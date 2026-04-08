import 'dotenv/config';
import express from 'express';
import { requireApiKey } from './middleware/auth.js';
import geminiRouter from './routes/gemini.js';
import qwenRouter from './routes/qwen.js';
import codexRouter from './routes/codex.js';
import copilotRouter from './routes/copilot.js';
import chatRouter from './routes/chat.js';

// Keep the process alive and ignore hangup signal so the server survives
// when launched from a shell that later closes (e.g. Termux background jobs)
process.on('SIGHUP', () => {});
process.stdin.resume();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

// Health check (no auth required)
app.get('/health', (_req, res) => res.json({ status: 'ok' }));

// Apply API key auth to all CLI routes
app.use(requireApiKey);

app.use('/gemini', geminiRouter);
app.use('/qwen', qwenRouter);
app.use('/codex', codexRouter);
app.use('/copilot', copilotRouter);
app.use('/chat', chatRouter);

// 404 handler
app.use((_req, res) => {
  res.status(404).json({
    error: 'Not found',
    endpoints: ['/health', '/gemini', '/qwen', '/codex', '/copilot', '/chat'],
  });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`SuperApi running on http://localhost:${PORT}`);
  console.log('Available endpoints: POST /gemini | /qwen | /codex | /copilot | /chat');
});
