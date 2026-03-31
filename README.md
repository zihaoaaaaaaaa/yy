# for yybabe — private chat UI + OpenAI backend

Single Node server: serves the static chat (`index.html`, `style.css`, `script.js`, `assets/`) and exposes `POST /chat` for OpenAI replies. **API keys stay on the server only.**

## Run locally

1. Install dependencies:

```bash
npm install
```

2. Create your local secret file (do **not** commit it):

```bash
cp .env.example .env
```

3. Edit `.env` and set:

```env
OPENAI_API_KEY=sk-...your_real_key...
```

4. Start the server:

```bash
npm start
```

5. Open in the browser:

```text
http://localhost:3000/
```

Use this URL (same origin) so `fetch("/chat")` works. Do not open `index.html` as `file://` or the chat API will fail.

## Environment variables

| Variable           | Required | Description                          |
|--------------------|----------|--------------------------------------|
| `OPENAI_API_KEY`   | Yes      | Your OpenAI API key (server only)    |
| `PORT`             | No       | Defaults to `3000`; Render sets this |

## Deploy (recommended: Render)

**Render** fits this app well: one Web Service running Node, `npm start`, and environment variable `OPENAI_API_KEY`.

1. Push this repo to GitHub (without `.env` — it is gitignored).
2. New **Web Service** → connect repo.
3. Build: `npm install` (or leave default install).
4. Start command: `npm start`.
5. Add environment variable `OPENAI_API_KEY` in the Render dashboard.
6. Deploy. Use the URL Render gives you (e.g. `https://your-app.onrender.com`).

**Vercel:** running Express as a long-lived server is not the default model; you’d need a serverless wrapper or a different layout. Prefer **Render**, **Railway**, or **Fly.io** for this Express app.

**GitHub Pages:** static hosting only — **no** secure OpenAI proxy. Do not use it for this API-backed version.

## Project layout

```text
server.js              # Express: static files + POST /chat
prompts/systemPrompt.js # Personality / style (edit here)
package.json
.env.example
.gitignore
index.html
style.css
script.js
assets/
```

## Security

- Never put `OPENAI_API_KEY` in frontend files or public repos.
- If a key was ever committed, rotate it in the OpenAI dashboard and use `.env` locally only.
