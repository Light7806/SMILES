# SMILES — Speak Science

SMILES turns English chemistry dictation into notes, formulas and equations.

## Run

1. Install Node.js 22 or newer.
2. Run `npm install`.
3. Optional: copy `.env.example` to `.env`, then set `GEMINI_API_KEY` there. Never commit this file or put the key in browser code.
4. Run `npm run dev` and open http://localhost:3000.
5. Restart the server after changing `.env`.

Without a key the screen starts and uses limited existing local rules. Gemini errors are displayed without replacing the current formula. Microphone use depends on browser support, microphone permission and the browser speech service. Typed input is available.

Try `sulphuric acid` (text), `sulphuric acid as formula`, `H two S O four as formula`, or `calcium hydroxide as formula`.

## Checks and packaging

- `npm test`: formula validation and API boundary tests with a mocked provider (no credits used).
- `npm run build`: production browser bundle.
- `npm start`: serve a built app locally.
- `docker compose up --build`: serve the app on port 3000, even without `.env` or a key.

The server keeps the Gemini key out of the browser. This is a local development app, not a public paid API gateway; add authentication and per-user quotas before public deployment with an owner's key.

## Current limits

This milestone supports neutral formulas, nested groups, lists and uncoefficiented equations. Explicit leading coefficients, hydrate dots, charges and isotopes are not yet supported by the full rendering pipeline and must not be silently simplified. Paragraph retention, contextual AI editing, ChemPy integration and measured accuracy are pending. Existing local parsing and editing remain a limited prototype, not a verified chemistry engine. Syntax and atom-balance checks do not establish reaction feasibility.

The original TSX was supplied before this session. New work includes the project setup, server API, validation module, tests, Docker files and Gemini/error-handling integration. Do not describe the original prototype as newly written hackathon code.
