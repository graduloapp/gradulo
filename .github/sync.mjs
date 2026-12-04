// Gradulo's website takes the newest version published in the admin panel (Supabase: app_versions + app_bundles) — the same page
// the Mac app installs. Checks: newer than the site has, SHA-256 matches, and the page is Gradulo for this same server.
import { readFileSync, writeFileSync, existsSync, appendFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const SB = process.env.SB_URL, KEY = process.env.SB_KEY;
const vcmp = (a, b) => { const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number); for (let i = 0; i < Math.max(x.length, y.length); i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d > 0 ? 1 : -1; } return 0; };
const get = async p => { const r = await fetch(`${SB}/rest/v1/${p}`, { headers: { apikey: KEY, Authorization: `Bearer ${KEY}` } }); if (!r.ok) throw new Error(`${p.split('?')[0]}: HTTP ${r.status} ${await r.text()}`); return r.json(); };
const out = (k, v) => process.env.GITHUB_OUTPUT && appendFileSync(process.env.GITHUB_OUTPUT, `${k}=${v}\n`);
// Anything wrong on the server side (read policies not set up yet, a broken bundle) keeps the site as it is: a warning, never a failed deploy.
try {
  const cur = existsSync('site/version.txt') ? readFileSync('site/version.txt', 'utf8').trim() : '0';
  const list = (await get('app_versions?select=version,has_bundle&has_bundle=eq.true')).sort((a, b) => vcmp(b.version, a.version));
  const v = list[0];
  if (!v || vcmp(v.version, cur) <= 0) { console.log(`Strona ma najnowszą wersję (${cur}).`); out('changed', 'false'); process.exit(0); }
  const [b] = await get(`app_bundles?select=version,html,sha256&version=eq.${encodeURIComponent(v.version)}`);
  if (!b?.html) throw new Error(`Brak strony dla wersji ${v.version}`);
  const sha = createHash('sha256').update(b.html, 'utf8').digest('hex');
  if (sha !== b.sha256) throw new Error('SHA-256 się nie zgadza — nic nie zmieniam');
  const m = /window\.BASIL_CFG = (\{[^\n]*?\});/.exec(b.html); let cfg = null; try { cfg = m && JSON.parse(m[1]); } catch (e) { }
  if (!cfg || cfg.url !== SB || cfg.version !== v.version) throw new Error('To nie jest Gradulo dla tego serwera — nic nie zmieniam');
  writeFileSync('site/index.html', b.html);
  writeFileSync('site/sw.js', readFileSync('site/sw.js', 'utf8').replace(/const VERSION = '[^']*'/, `const VERSION = '${v.version}-${sha.slice(0, 10)}'`));
  writeFileSync('site/version.txt', v.version + '\n');
  console.log(`Strona: ${cur} → ${v.version}`); out('changed', 'true'); out('version', v.version);
} catch (e) {
  console.log(`::warning::Strona zostaje przy wersji ${existsSync('site/version.txt') ? readFileSync('site/version.txt', 'utf8').trim() : '?'}: ${e.message}`);
  out('changed', 'false');
}
