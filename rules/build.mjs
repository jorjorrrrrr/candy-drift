// Proves rules/Rules.dfy and turns it into src/rules/generated.js.
// Needs Dafny 4.11 (`dotnet tool install dafny --version 4.11.0`) and z3 on the PATH.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const dafny = process.env.DAFNY || 'dafny';
const out = mkdtempSync(join(tmpdir(), 'rules-'));
const log = execFileSync(dafny, ['translate', 'js', 'rules/Rules.dfy', '--allow-warnings', '--include-runtime',
  '--verification-time-limit', '60', '--output', join(out, 'Rules')], { encoding: 'utf8' });
const verdict = log.match(/finished with (\d+) verified, (\d+) errors?.*/);
if (!verdict || verdict[2] !== '0' || /timed out|time out/.test(verdict[0])) { console.error(log); process.exit(1); }
const file = readdirSync(out).find((f) => f.endsWith('.js'));
let js = readFileSync(join(out, file), 'utf8');
// the generated runtime talks to Node; the page has neither require nor process
js = js.replace(/const BigNumber = require\(['"]bignumber\.js['"]\);?/, '')
  .replace(/require\(['"]process['"]\)/g, '({ argv: [], stdout: { write() {} } })')
  .replace(/\bprocess\.(stdout|exitCode|argv)/g, '__proc.$1');
if (/require\(/.test(js)) throw new Error('a require() is left in the generated file');
const proofs = readFileSync('rules/Rules.dfy', 'utf8');
if (/\bassume\b|\{:axiom\}|\{:verify false\}/.test(proofs)) throw new Error('the proofs must not assume anything');
writeFileSync('src/rules/generated.js', `// GENERATED from rules/Rules.dfy by \`npm run rules\` - do not edit.\n// ${verdict[0]}\n/* eslint-disable */\nimport BigNumber from 'bignumber.js';\nconst __proc = { argv: [], exitCode: 0, stdout: { write() {} } };\n${js}\nexport { Rules, _dafny };\n`);
console.log(verdict[0]);
