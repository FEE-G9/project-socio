// Vercel serverless function for /api/sociobot.
// Local dev and preview use the same handler through vite.config.js.
import { createSocioBotHandler } from "../server/sociobot.js";

export default createSocioBotHandler({
  apiKey: process.env.GEMINI_API_KEY,
  model: process.env.GEMINI_MODEL || undefined,
});
