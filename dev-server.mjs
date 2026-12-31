// Runs the site and the backend together on this computer, using local Ollama instead of Groq.
// Start: node dev-server.mjs   then open http://localhost:8788
// Voice typing needs Groq, so it is not available in this mode.
import http from "node:http";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import worker from "./worker/src/index.js";

const port = Number(process.env.PORT || 8788);
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "docs");
const env = {
  GROQ_API_KEY: "local-ollama",
  GROQ_BASE_URL: process.env.AI_BASE_URL || "http://127.0.0.1:11434/v1",
  CHAT_MODELS: process.env.CHAT_MODELS || "qwen3:4b-instruct-2507-q4_K_M",
  ALLOWED_ORIGINS: `http://localhost:${port}`,
};
const types = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml" };

http
  .createServer(async (req, res) => {
    const url = new URL(req.url, `http://localhost:${port}`);
    if (url.pathname.startsWith("/api/")) {
      const chunks = [];
      for await (const c of req) chunks.push(c);
      const hasBody = !["GET", "HEAD"].includes(req.method);
      const r = await worker.fetch(
        new Request(url, { method: req.method, headers: req.headers, body: hasBody ? Buffer.concat(chunks) : undefined }),
        env,
      );
      res.writeHead(r.status, Object.fromEntries(r.headers));
      return res.end(Buffer.from(await r.arrayBuffer()));
    }
    const file = path.join(root, url.pathname === "/" ? "index.html" : decodeURIComponent(url.pathname));
    if (!file.startsWith(root + path.sep)) return res.writeHead(403).end();
    try {
      const data = await readFile(file);
      res.writeHead(200, { "Content-Type": (types[path.extname(file)] || "application/octet-stream") + "; charset=utf-8" });
      res.end(data);
    } catch {
      res.writeHead(404).end("Not found");
    }
  })
  .listen(port, "127.0.0.1", () => console.log(`http://localhost:${port}`));
