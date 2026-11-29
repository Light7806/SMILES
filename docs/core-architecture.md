# Shared chemistry dictation plan

## Current architecture review
| Area | Current behavior | Required change |
| --- | --- | --- |
| React canvas | Single-expression workflow | Paragraph text fields and shared engine |
| `src/speech.mjs` | Browser speech controller | Provider-independent events and segment IDs |
| `server/app.mjs` | Gemini single-request interpretation and ChemPy balance route | Document endpoint and checked span output |
| `server/exact-notation.mjs` | Spoken symbols; equals becomes arrow | Preserve operators; apply only within authorized spans |
| `server/chemistry.mjs` | Validation/rendering helpers | Shared structured expression validation and Unicode/LaTeX output |
| `chemistry_service.py` | ChemPy subprocess | Explicit-only balancing; package Python dependencies |
| Sarvam and Electron | Not integrated | Add adapters after shared engine |

## Flow
Speech → finalized transcript → explicit-marker detector → Gemini/rules → checked replacements → chemistry validation/rendering → web field or desktop insertion.

Show partial speech immediately. Convert stable completed segments; buffer unfinished expressions. Stop flushes the remaining segment. Track IDs to avoid repeated API requests and duplicate insertion. This reduces perceived delay; it is not primarily a memory optimization.

## Replacement contract
Proposed endpoint: `POST /api/v1/documents/interpret` with `documentId`, `revision`, `transcript`, `locale` and optional `selectedExpressionId`. Server assigns `requestId`. Both clients share the endpoint; neither contains service secrets.

Response follows `schemas/replacements.schema.json`. Adapt the schema to Gemini's supported schema subset during implementation. Server owns document/request identity. The model supplies expression data, never a rewritten paragraph. Deterministic renderers generate Unicode/LaTeX.

Example: `Water as a formula is useful.` has replacement `[0,18)` = `Water as a formula`, marker `[6,18)` = `as a formula`, species `H2O`, coefficient 1, operator `none`, no products, balance false. Result: `H₂O is useful.`

Executor rules:
1. UTF-16 code-unit offsets; start inclusive/end exclusive. Do not split surrogate pairs.
2. Match document revision/request; discard stale responses and duplicate application.
3. Require exact `original` substring match, in-bounds non-overlapping ranges.
4. Require a recognized explicit marker inside every replacement. Remove the marker, preserve surrounding punctuation. Marker presence alone does not prove the inferred span start is correct: test paragraph boundaries.
5. Validate supported chemistry and preserve requested operators/coefficients. A model balance flag is insufficient: independently require an explicit balance command.
6. Apply from right to left; preserve every unrelated character. Keep original/output offsets separately and retain undo history.
7. Leave uncertain spans unchanged with focused review questions. Review and replacement spans must not conflict. Malformed responses must not corrupt the document.

JSON Schema checks shapes only. These semantic checks require the executor, which is the next implementation step.

## Commands, speech and desktop
Use a separate command contract for replace-expression, set-operator, balance-expression and undo, with target expression ID and revision. English/Hinglish interpretation proposes commands; deterministic code enforces scope. Ask if multiple targets match.

Speech interface: `start({locale,onPartial,onFinal,onState,onError})`, `stop()`, `dispose()`. Final events carry sessionId, segmentId, revision, text and provider. Sarvam audio passes through the backend with size/time limits and cancellation. Verify supported formats and streaming from official documentation during implementation. Do not assume Web Speech works in Electron; offer retry/typed-input paths there when speech is unavailable.

Electron main owns shortcuts, window positioning and OS insertion. Isolate the renderer and expose narrow IPC. Remember the target field and avoid pasting into another app after focus changes. Never automatically submit/send messages. Declare tested supported applications and provide clipboard copying elsewhere.

## Modular implementation and acceptance gates
1. Replacement executor: repeated names, two marked spans, unmarked prose, punctuation, emoji, stale results, overlap and bad markers.
2. Shared chemistry: groups, hydrates, coefficients, operator preservation and explicit balancing with atom conservation. Unsupported cases request review.
3. Gemini/rule adapters: three speech styles, English/Hinglish commands, failures and ambiguity; typed and recognized identical text use the same path.
4. Playground: live transcript, paragraph output, corrections/undo, no duplicate segments and no-key startup.
5. Sarvam: real recording tests, permission errors, cancellation and browser fallback.
6. Electron: floating widget, shortcut, state feedback, safe insertion and clipboard fallback.
7. Delivery: clean Docker with ChemPy, hosted playground, real download artifact when available, video and PDF.

## Benchmark
Begin with a small reviewed regression set, then expand to 1,000 development cases including at least 400 mixed paragraphs. Hold out 200 independent cases with substantial mixed paragraphs and unseen wording. Avoid near-duplicate train/evaluation pairs; no model training is planned.

Record expected spans, unchanged prose, formula/operator/coefficient output and necessary clarifications. Compare rules against Gemini. Measure recognition error separately from interpretation, latency and total correction time. Syntax/molar mass cannot verify name mappings or reaction feasibility.
