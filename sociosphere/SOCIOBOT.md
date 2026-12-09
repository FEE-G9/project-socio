# SocioBot Gemini setup

SocioBot uses Gemini for website questions when a key is configured. Without a key or when Gemini is unavailable, it falls back to its local answers.

1. Create a Gemini API key in [Google AI Studio](https://aistudio.google.com/apikey).
2. In this project directory, create `.env.local` with:

   ```dotenv
   GEMINI_API_KEY=your_key_here
   GEMINI_MODEL=gemini-3.5-flash-lite
   ```

3. Restart `npm run dev` or `npm run preview` after changing the key.

Keep the key on the server. Do not use a `VITE_` prefix, put it in browser code, or commit `.env.local`.

The API endpoint runs in the Vite development and preview servers. A static hosting service does not run this endpoint; a deployed app needs a backend hosting the handler in `server/sociobot.js` and real authentication and usage controls before being exposed publicly. The existing app's localStorage login is not server-side authentication.

Questions, recent conversation, FAQ information, national emergency contacts, the resident's own report summaries and maintenance entries, and colony notices and expense summaries are sent to Google when Gemini is used. They are derived from the data currently stored in the browser. Gemini can make mistakes; emergency and financial information should be checked against the relevant page or colony office.
