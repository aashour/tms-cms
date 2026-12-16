// SCA gate (SDD §9.3): fail on any High/Critical advisory in production deps, except reviewed ones.
// Usage: npm audit --omit=dev --json | node scripts/audit-gate.mjs
// Each exception names the advisory and the only vulnerable versions it covers; see docs/notes/open-questions.md.
import { execSync } from 'node:child_process';

const EXCEPTIONS = {
  // zod < 4.6.6 memory exhaustion: zod@3 inside koa-body/koa-session validates their own startup options only.
  'https://github.com/advisories/GHSA-mrhx-c7xc-m3w5': ['3.25.76'],
};

// Installed versions of `name` inside the advisory range.
const installed = (name, range) =>
  new Set(
    execSync(`npm ls "${name}@${range}" --all --omit=dev --parseable --long`, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
      .split('\n')
      .filter((l) => l.includes(`:${name}@`))
      // "<path>:<name>@<version>[:OVERRIDDEN]"; the path itself may contain ':' on Windows
      .map((l) => l.slice(l.lastIndexOf(`:${name}@`) + name.length + 2).split(':')[0]),
  );

let input = '';
for await (const chunk of process.stdin) input += chunk;
const report = JSON.parse(input);

const blocking = new Set();
for (const v of Object.values(report.vulnerabilities ?? {})) {
  for (const a of v.via.filter((x) => typeof x === 'object')) {
    if (!['high', 'critical'].includes(a.severity)) continue;
    const allowed = EXCEPTIONS[a.url];
    // An exception holds only while every vulnerable installed copy is a reviewed version.
    if (allowed && [...installed(a.name, a.range)].every((ver) => allowed.includes(ver))) continue;
    blocking.add(`${a.severity} ${v.name}: ${a.title} (${a.url})`);
  }
}
if (blocking.size) {
  console.error(['Blocking advisories:', ...blocking].join('\n'));
  process.exit(1);
}
const { high, critical } = report.metadata.vulnerabilities;
console.log(`audit gate: pass (${high} high / ${critical} critical, all reviewed exceptions)`);
