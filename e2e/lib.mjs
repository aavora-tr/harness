export const results = [];
export function check(name, ok, detail = '') {
  results.push({ name, ok, detail });
  console.log(`${ok ? '  PASS' : '  FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
  return ok;
}
export function section(t) { console.log(`\n=== ${t} ===`); }
export function summary() {
  const bad = results.filter((r) => !r.ok);
  console.log(`\n${results.length - bad.length}/${results.length} checks passed`);
  if (bad.length) {
    console.log('FAILED:');
    for (const b of bad) console.log(`  - ${b.name} ${b.detail}`);
  }
  return bad.length === 0;
}
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
