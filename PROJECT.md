# SMILES — current product vision

## Submission scope — November 29
The hackathon demo, pitch and benchmark cover English chemistry dictation. Multilingual support and Sarvam evaluation are deferred beyond submission. This scope supersedes the earlier provider roadmap below.

## Authoritative update — November 28, 2026
This section supersedes the historical notes below.

SMILES is a system-wide scientific dictation utility inspired by Wispr Flow, not primarily a chemistry canvas. Implement Chemistry only for the hackathon. Other sciences remain future scope.

### Two entry points, one engine
- Public website: landing page, interactive text-field playground and desktop download when available. Judges can test without installing anything.
- Windows Electron assistant: movable always-on-top microphone widget, global activation shortcut, listening/processing states, Unicode insertion into supported external text fields and clipboard fallback. Do not promise support for every app.
- Prioritize the public playground and mandatory submission materials. Deliver a working Windows prototype if possible; installer packaging is a stretch goal.

### Intelligence and speech
- Keep Gemini 2.5 Flash: chemistry system prompt, structured JSON, few-shot examples, scientific spans and contextual English/Hinglish commands.
- Suspend Qwen2.5-1.5B and QLoRA training. Reconsider only if benchmarks show a clear need.
- Repurpose 1,000 specialized examples for development and retain 200 independent evaluation examples. Mixed paragraphs must be a major part of both.
- Sarvam AI is the preferred speech provider; browser Web Speech API is the keyless fallback. Put both behind a provider-independent interface.
- Credentials stay on the backend, never in frontend or desktop bundles. Startup and limited deterministic interpretation must work without keys.
- Preserve the rule-based interpreter as fallback and benchmark.

### Required behavior
Support detailed symbols/brackets, shortened recoverable descriptions, and compound names. Recover clear recognition mistakes; request focused clarification when several meanings remain plausible.

Convert only explicitly marked scientific spans. Preserve all unrelated paragraph text.

Input: “Today I learnt about sulfuric acid and sulfuric acid as a formula. Glucose as a formula is also important.”

Output: “Today I learnt about sulfuric acid and H₂SO₄. C₆H₁₂O₆ is also important.”

“Calcium oxide plus water equals calcium hydroxide as an equation” becomes “CaO + H₂O = Ca(OH)₂”. Preserve sentence punctuation outside the replacement.

Preserve requested operators and coefficients. Balance only when explicitly requested, never as a mandatory dictation step. Do not silently invent reaction products. Gemini supplies structured replacement instructions; deterministic code checks and applies them without rewriting prose. Keep uncertain spans unchanged for non-blocking review, with the original transcript and undo history.

Natural corrections should identify the intended expression and document revision. If several targets match, ask rather than replacing every occurrence. Deterministic chemistry validation, balancing and rendering do not prove that a name mapping is correct or that a reaction occurs.

### Current code and required changes
Present: React/Vite canvas, Express/Gemini interpretation, rule fallback, browser speech controller, formula validation/rendering and ChemPy subprocess balancing route. The historical claim below that ChemPy is not integrated is obsolete.

Missing: mixed-paragraph replacement engine, Sarvam adapter, Electron assistant and landing/download flow. The current prompt/parser convert equals into an arrow, which must change. Docker needs Python/ChemPy packaging and clean-start verification. Existing tests do not establish paragraph or external-application support.

### Delivery sequence
1. Establish replacement schema and deterministic executor; test unchanged text and explicit markers.
2. Extract shared chemistry handling and preserve operators and coefficients.
3. Add Gemini span interpretation and rule-based paragraph fallback.
4. Build web paragraph dictation, review, natural corrections and undo.
5. Add Sarvam and verify Web Speech fallback and keyless operation.
6. Build the Electron widget and safe text insertion using the same engine.
7. Benchmark, deploy, package and complete submission materials.

Detailed contract: [architecture plan](docs/core-architecture.md), [JSON schema](schemas/replacements.schema.json). These describe the target; they are not yet wired into the application.

Measure recognition, interpretation, preserved text, latency and correction time separately. Savings require measured comparisons; ₹49/month remains a pricing experiment.

User-supplied deadline: November 30, 2026. Required deliverables: public repository, Docker Compose with exposed app port, startup without secrets or `.env`, `.env.example`, approximately 300+ original hackathon lines, demo video up to three minutes and a text-readable pitch PDF covering problem, users, dependencies and launch plan. The competition calls hosting optional; this project prioritizes a public playground.

The assistant implements and tests; the user supplies realistic voice trials and intended wording. Keep explanations short and simple.


## Desktop preview progress — November 28
Electron portable Windows preview now packages as `release/SMILES-Windows-Preview.exe` (~112 MB). Website download controls use `/api/desktop` and serve the real file when present. The movable always-on-top badge expands to recording/result/settings controls; Ctrl+Alt+Space toggles recording. Microphone consent is requested, tracks stop on completion, recordings are limited to 25 seconds. Clipboard copy is implemented; automatic external insertion is not yet implemented.

Desktop and browser reuse `createSmilesEngine`, with an injected IPC transport in the desktop client. Backend speech prefers configured Sarvam, with Gemini audio transcription as the current local-preview fallback because no Sarvam key is configured. Keys remain server-side. Default backend is localhost; other computers require a deployed HTTPS backend set in desktop Settings. No public deployment has been performed.

Verified: web/desktop builds, 27 tests, Electron renderer/preload isolation and window expansion smoke check, packaged archive excludes `.env`, executable download response. Real microphone transcription and third-party application paste still require interactive testing. See `docs/desktop-preview.md`. Public abuse controls, signed installer and automatic insertion remain outstanding.


Desktop 0.1.1 update: native Windows Unicode insertion now targets the external window selected before recording. Checks window identity/focus and avoids sending Enter or shortcuts. Copy remains the fallback. Verified exact Unicode/subscripts in a real temporary Windows text field; browser-specific field compatibility and live voice-to-Google-search still need user testing.
