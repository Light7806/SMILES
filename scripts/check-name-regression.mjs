// Small live evaluation, not a runtime dictionary. No expected formulas are
// sent to Gemini. The same recognized text is used for voice/typed parity.
const cases = [
  ['typed equivalent', 'Traumatic acid as formula', 'C12H20O4'],
  ['dictated equivalent', 'Traumatic acid as formula', 'C12H20O4'],
  ['different capitalization', 'traumatic acid as formula', 'C12H20O4'],
  ['inorganic name', 'Dioxygen difluoride as formula', 'O2F2'],
  ['hydrate regression', 'Potassium ferrocyanide trihydrate as formula', 'K4[Fe(CN)6]·3H2O'],
  ['uncommon name', 'Succinic acid as formula', 'C4H6O4'],
];
let failures = 0;
for (const [label, text, expected] of cases) {
  const response = await fetch('http://localhost:3000/api/interpret', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({text}), signal: AbortSignal.timeout(35000)});
  const data = await response.json();
  const pass = response.ok && data.kind === 'formula' && data.reactants?.[0] === expected && data.products?.length === 0;
  if (!pass) failures++;
  console.log(JSON.stringify({label, text, pass, result: data}));
  if (!response.ok) break;
}
process.exitCode = failures ? 1 : 0;
