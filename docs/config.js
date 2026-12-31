// Address of the Cloudflare backend, e.g. "https://jhatpat-ai.YOUR-NAME.workers.dev"
// Never put the Groq API key here: everyone can read this file.
window.API_BASE = ["localhost", "127.0.0.1"].includes(location.hostname) ? "" : "https://jhatpat-ai.shubham-ai.workers.dev";
