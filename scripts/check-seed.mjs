// Seed drift check: the UI-string seed must hold exactly the tms-web next-intl keys, per locale.
// Usage: npm run check:seed (exit 1 on any key missing in either direction).
// Values are not compared: the seed never overwrites, and editors may change text in the CMS.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const flat = (m, prefix = '') =>
  Object.entries(m).flatMap(([k, v]) => (typeof v === 'string' ? [prefix + k] : flat(v, `${prefix}${k}.`)));

// Returns one line per difference; empty when seed and web agree.
export function drift(seed, web) {
  const out = [];
  for (const locale of Object.keys(web)) {
    const s = new Set(flat(seed[locale] ?? {}));
    const w = new Set(flat(web[locale]));
    for (const k of w) if (!s.has(k)) out.push(`${locale} ${k}: in tms-web, missing in seed`);
    for (const k of s) if (!w.has(k)) out.push(`${locale} ${k}: in seed, missing in tms-web`);
  }
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const read = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url), 'utf8'));
  const seed = read('../src/seed/ui-strings.json');
  const web = { en: read('../../tms-web/src/i18n/messages/en.json'), ar: read('../../tms-web/src/i18n/messages/ar.json') };
  const diff = drift(seed, web);
  for (const line of diff) console.error(line);
  console.log(diff.length ? `seed drift: ${diff.length} difference(s)` : 'seed matches tms-web');
  process.exit(diff.length ? 1 : 0);
}
