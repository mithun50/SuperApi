# SuperApi

A lightweight **Node.js + Express** REST API server that wraps four AI CLIs — **Gemini**, **Qwen**, **Codex**, and **Copilot** — into HTTP endpoints. Responses can be streamed live via Server-Sent Events (SSE) or returned as a single JSON object.

```
┌─────────────┐        ┌──────────────┐        ┌───────────────────┐
│  Any client │──HTTP──▶  SuperApi    │──spawn─▶  gemini / qwen /   │
│  (curl, JS) │◀──SSE──│  :3000       │◀──pipe──  codex / copilot   │
└─────────────┘        └──────────────┘        └───────────────────┘
```

---

## Table of Contents

1. [Requirements](#requirements)
2. [Installation](#installation)
3. [Configuration](#configuration)
4. [Starting the server](#starting-the-server)
5. [Authentication](#authentication)
6. [Endpoints](#endpoints)
7. [Request & Response format](#request--response-format)
8. [curl Examples](#curl-examples)
9. [JavaScript fetch Examples](#javascript-fetch-examples)
10. [Playground UI](#playground-ui)
11. [Project structure](#project-structure)
12. [Error reference](#error-reference)

---

## Requirements

- **Node.js ≥ 18**
- The following CLIs installed and authenticated globally:

| CLI | Install | Docs |
|-----|---------|------|
| Gemini | `npm i -g @google/gemini-cli` | [gemini.google.com/cli](https://gemini.google.com) |
| Qwen | `npm i -g @qwen-code/qwen-code` | [qwen.ai](https://qwen.ai) |
| Codex | `npm i -g @mmmbuto/codex-cli-termux` | [openai.com/codex](https://openai.com) |
| Copilot | `npm i -g @github/copilot` | [gh.io/copilot-cli](https://gh.io/copilot-cli) |

---

## Installation

```bash
git clone <repo-url>
cd SuperApi
npm install
```

---

## Configuration

Copy the example env file and set your values:

```bash
cp .env.example .env
```

`.env` variables:

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `API_KEY` | ✅ | — | Secret key clients must send in `X-API-Key` header |
| `PORT` | ❌ | `3000` | Port to listen on |

---

## Starting the server

```bash
# Production
npm start

# Development (auto-restarts on file changes)
npm run dev
```

Server output:
```
SuperApi running on http://localhost:3000
Available endpoints: POST /gemini | /qwen | /codex | /copilot | /chat
```

---

## Authentication

Every CLI endpoint requires the `X-API-Key` header. Requests without it (or with a wrong key) receive `401 Unauthorized`.

```
X-API-Key: your-secret-key-here
```

The `/health` endpoint is **public** (no key required).

---

## Endpoints

### `GET /health`
Returns server status. No authentication required.

**Response:**
```json
{ "status": "ok" }
```

---

### `POST /gemini`
Sends a prompt to the **Gemini CLI** (`gemini -p "..." -y`).

| Field | Type | Required | Default | Description |
|-------|------|----------|---------|-------------|
| `prompt` | string | ✅ | — | The prompt to send |
| `model` | string | ❌ | CLI default | Override model (e.g. `gemini-2.5-flash`, `gemini-2.0-flash`) |
| `stream` | boolean | ❌ | `true` | `true` = SSE stream, `false` = full JSON |

---

### `POST /qwen`
Sends a prompt to the **Qwen CLI** (`qwen "..."`).

| Field | Type | Required | Default | Description |
|-------|------|----------|---------|-------------|
| `prompt` | string | ✅ | — | The prompt to send |
| `model` | string | ❌ | CLI default | Override model (e.g. `qwen-max`, `qwen-plus`) |
| `system_prompt` | string | ❌ | — | Custom system prompt for this request |
| `stream` | boolean | ❌ | `true` | `true` = SSE stream, `false` = full JSON |

---

### `POST /codex`
Sends a prompt to the **Codex CLI** (`codex exec "..."`).

| Field | Type | Required | Default | Description |
|-------|------|----------|---------|-------------|
| `prompt` | string | ✅ | — | The prompt to send |
| `model` | string | ❌ | CLI default | Override model (e.g. `gpt-5.4`, `o3`) |
| `stream` | boolean | ❌ | `true` | `true` = SSE stream, `false` = full JSON |

---

### `POST /copilot`
Sends a prompt to the **GitHub Copilot CLI** (`copilot -p "..." --allow-all-tools`).

| Field | Type | Required | Default | Description |
|-------|------|----------|---------|-------------|
| `prompt` | string | ✅ | — | The prompt to send |
| `stream` | boolean | ❌ | `true` | `true` = SSE stream, `false` = full JSON |

---

### `POST /chat` *(unified endpoint)*
Routes to any of the four CLIs based on the `model` field. Ideal for clients that switch models dynamically.

| Field | Type | Required | Default | Description |
|-------|------|----------|---------|-------------|
| `prompt` | string | ✅ | — | The prompt to send |
| `model` | string | ✅ | — | CLI to use: `gemini`, `qwen`, `codex`, or `copilot` |
| `model_override` | string | ❌ | — | Specific model name forwarded to the CLI |
| `system_prompt` | string | ❌ | — | System prompt (Qwen only) |
| `stream` | boolean | ❌ | `true` | `true` = SSE stream, `false` = full JSON |

---

## Request & Response format

### Streaming response (`stream: true`, default)

Content-Type: `text/event-stream`

Each SSE event is a JSON object on a `data:` line:

```
data: {"text": "Here is the answer..."}
data: {"text": " and more output..."}
data: {"error": "some stderr message"}   ← only on CLI warnings/errors
data: [DONE]
```

The stream ends with `data: [DONE]`.

### Non-streaming response (`stream: false`)

Content-Type: `application/json`

```json
{
  "model": "gemini",
  "response": "Full output from the CLI..."
}
```

### Error response

```json
{ "error": "human-readable message" }
```

---

## curl Examples

### Health check
```bash
curl http://localhost:3000/health
```

### Gemini — non-streaming
```bash
curl -s -X POST http://localhost:3000/gemini \
  -H "X-API-Key: your-secret-key-here" \
  -H "Content-Type: application/json" \
  -d '{"prompt": "What is 2+2?", "stream": false}'
```

### Gemini — streaming (SSE)
```bash
curl -N -X POST http://localhost:3000/gemini \
  -H "X-API-Key: your-secret-key-here" \
  -H "Content-Type: application/json" \
  -d '{"prompt": "Explain quantum entanglement in simple terms"}'
```

### Qwen — with system prompt
```bash
curl -N -X POST http://localhost:3000/qwen \
  -H "X-API-Key: your-secret-key-here" \
  -H "Content-Type: application/json" \
  -d '{
    "prompt": "Refactor this function to use async/await",
    "system_prompt": "You are an expert TypeScript developer. Reply with code only.",
    "stream": false
  }'
```

### Codex — with model override
```bash
curl -s -X POST http://localhost:3000/codex \
  -H "X-API-Key: your-secret-key-here" \
  -H "Content-Type: application/json" \
  -d '{"prompt": "Write a binary search in Python", "model": "gpt-5.4", "stream": false}'
```

### Copilot — streaming
```bash
curl -N -X POST http://localhost:3000/copilot \
  -H "X-API-Key: your-secret-key-here" \
  -H "Content-Type: application/json" \
  -d '{"prompt": "Review my last git commit and suggest improvements"}'
```

### Unified /chat endpoint
```bash
curl -N -X POST http://localhost:3000/chat \
  -H "X-API-Key: your-secret-key-here" \
  -H "Content-Type: application/json" \
  -d '{
    "prompt": "Write a hello world in Rust",
    "model": "gemini",
    "model_override": "gemini-2.5-flash"
  }'
```

### 401 Unauthorized (wrong key)
```bash
curl -s -X POST http://localhost:3000/gemini \
  -H "X-API-Key: wrong-key" \
  -H "Content-Type: application/json" \
  -d '{"prompt": "hi"}'
# → {"error":"Unauthorized: invalid or missing X-API-Key header"}
```

---

## JavaScript fetch Examples

### Streaming with EventSource-style fetch
```js
async function streamSuperApi(prompt, model = 'gemini') {
  const res = await fetch('http://localhost:3000/chat', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-API-Key': 'your-secret-key-here',
    },
    body: JSON.stringify({ prompt, model, stream: true }),
  });

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    for (const line of buffer.split('\n')) {
      if (!line.startsWith('data:')) continue;
      const payload = line.slice(5).trim();
      if (payload === '[DONE]') return;
      const { text } = JSON.parse(payload);
      if (text) process.stdout.write(text);  // or append to DOM
    }
    buffer = '';
  }
}

streamSuperApi('Explain closures in JavaScript', 'qwen');
```

### Non-streaming
```js
const res = await fetch('http://localhost:3000/codex', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'X-API-Key': 'your-secret-key-here',
  },
  body: JSON.stringify({ prompt: 'Write a Fibonacci function', stream: false }),
});
const { model, response } = await res.json();
console.log(`[${model}]`, response);
```

---

## Playground UI

A ready-made browser playground is included at `examples/index.html`.

**To use it:**

1. Start SuperApi: `npm start`
2. Open `examples/index.html` in your browser (double-click, or serve it):
   ```bash
   # Using Python
   python3 -m http.server 8080 --directory examples
   # Then open http://localhost:8080
   ```
3. Set your **Base URL** (`http://localhost:3000`) and **API Key**
4. Pick a model, type a prompt, hit **Send**

**Features:**
- Model picker (Gemini · Qwen · Codex · Copilot)
- Live SSE streaming with blinking cursor
- Toggle between streaming and full-JSON mode
- System prompt field (Qwen)
- Model override field
- Raw request/response inspector panel
- Dark theme

---

## Project structure

```
SuperApi/
├── src/
│   ├── index.js              ← Express server entry (PORT, middleware, routes)
│   ├── middleware/
│   │   └── auth.js           ← X-API-Key validation
│   ├── routes/
│   │   ├── gemini.js         ← POST /gemini
│   │   ├── qwen.js           ← POST /qwen
│   │   ├── codex.js          ← POST /codex
│   │   ├── copilot.js        ← POST /copilot
│   │   └── chat.js           ← POST /chat (unified router)
│   └── utils/
│       └── cliRunner.js      ← spawn process + SSE / buffer helper
├── examples/
│   └── index.html            ← Browser playground UI
├── .env                      ← Local secrets (gitignored)
├── .env.example              ← Template for .env
├── .gitignore
├── package.json
└── README.md
```

---

## Error reference

| HTTP | Body | Cause |
|------|------|-------|
| `200` | SSE stream or JSON | Success |
| `400` | `{"error": "\"prompt\" is required"}` | Missing `prompt` field |
| `400` | `{"error": "\"model\" is required and must be one of: ..."}` | `/chat` called without valid `model` |
| `401` | `{"error": "Unauthorized: ..."}` | Missing or wrong `X-API-Key` |
| `404` | `{"error": "Not found", "endpoints": [...]}` | Unknown route |
| `500` | `{"error": "CLI exited with code N"}` | CLI process failed |
