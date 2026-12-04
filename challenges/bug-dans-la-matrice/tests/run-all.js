/* Runs every *.test.js in sequence; exits non-zero if any fails. */
const { spawnSync } = require('child_process');
const path = require('path');
const files = ['journey.test.js', 'a11y-mobile.test.js', 'premortem.test.js'];
let failed = 0;
for (const f of files) {
  console.log('\n══════ ' + f + ' ══════');
  const r = spawnSync(process.execPath, [path.join(__dirname, f)], { stdio: 'inherit' });
  if (r.status !== 0) failed++;
}
console.log(failed ? `\n${failed} suite(s) failed` : '\nAll suites passed');
process.exit(failed ? 1 : 0);
