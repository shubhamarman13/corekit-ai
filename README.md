# NeuroStack AI

A simple test website with 9 AI tools: summary, Hindi-English translation, grammar, quiz, email/message, resume/bio, voice to text, video script, hashtags.

| Part | Where it runs |
|---|---|
| Website (`docs/`) | GitHub Pages |
| Backend (`worker/`) | Cloudflare Workers |
| AI models | Groq API |

The Groq API key is stored only as a Cloudflare secret. Never write it in this repository.

## Run on your computer

With Ollama running:

    node dev-server.mjs

Open http://localhost:8788. Voice to text needs Groq, so it does not work in this mode.

Backend checks: `node test.mjs`

## Put it online

1. Create a key at https://console.groq.com/keys
2. In `worker/`: `npx wrangler login`, then `npx wrangler deploy`, then `npx wrangler secret put GROQ_API_KEY`
3. Put the Worker address in `docs/config.js`
4. GitHub: Settings > Pages > Deploy from a branch > `main`, folder `/docs`

If the site address changes, update `ALLOWED_ORIGINS` in `worker/wrangler.toml` and deploy again.