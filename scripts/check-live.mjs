// Explicit, small live check: calls the local app, never reads or prints its key.
const base = 'http://localhost:3000';
const health = await fetch(`${base}/api/health`).then(r => r.json());
console.log(JSON.stringify({configured: health.geminiConfigured, model: health.model}));
if (!health.geminiConfigured) process.exit(1);
const cases = [
  ['ordinary text', 'Sulphuric acid', {kind: 'text', text: 'Sulphuric acid'}],
  ['chemical name', 'Sulphuric acid as formula', {reactants: ['H2SO4'], products: []}],
  ['spoken symbols', 'H two S O four as formula', {reactants: ['H2SO4'], products: []}],
  ['grouped compound', 'Calcium hydroxide as formula', {reactants: ['Ca(OH)2'], products: []}],
  ['equation', 'Ferric chloride plus sodium hydroxide gives ferric hydroxide plus sodium chloride as equation', {reactants: ['FeCl3', 'NaOH'], products: ['Fe(OH)3', 'NaCl']}],
  ['unclear name', 'Iron chloride as formula', {kind: 'clarification'}],
];
let passed = 0;
for (const [name, text, expected] of cases) {
  const start = performance.now();
  try {
    const response = await fetch(`${base}/api/interpret`, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({text}), signal: AbortSignal.timeout(35000)});
    const actual = await response.json();
    const ok = response.ok && Object.entries(expected).every(([k, v]) => JSON.stringify(actual[k]) === JSON.stringify(v));
    if (ok) passed++;
    console.log(JSON.stringify({name, passed: ok, seconds: Math.round((performance.now() - start) / 100) / 10, status: response.status, result: actual}));
    if (!response.ok) break; // Avoid spending more requests on a configuration failure.
  } catch { console.log(JSON.stringify({name, passed: false, error: 'Local request failed or timed out.'})); break; }
}
console.log(JSON.stringify({passed, total: cases.length}));
if (passed !== cases.length) process.exitCode = 1;
