import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {readFileSync, readdirSync} from 'node:fs';
import {join} from 'node:path';
import {prepareReleaseAssets} from '../lib/release-assets.mjs';

const request = promisify(execFile);
const origin = new URL(process.argv[2] ?? 'https://bidayaat.qa/');
const root = join(process.cwd(), 'public');
const prefix = prepareReleaseAssets(root);
const fetchBytes = async path => (await request('curl', [
  '--fail', '--silent', '--show-error', '--location', '--max-time', '25',
  new URL(path, origin).href,
], {encoding: 'buffer', maxBuffer: 32 * 1024 * 1024})).stdout;

const html = (await fetchBytes('/')).toString('utf8');
if (!html.includes(prefix + '/bidayaat-app.js')) {
  throw new Error('Live HTML is not referencing expected release ' + prefix);
}
const modules = readdirSync(join(root, prefix)).filter(name => name.endsWith('.js'));
for (let i = 0; i < modules.length; i += 6) {
  await Promise.all(modules.slice(i, i + 6).map(async name => {
    const actual = await fetchBytes(prefix + '/' + name);
    const expected = readFileSync(join(root, name));
    if (!actual.equals(expected)) throw new Error('Live asset differs: ' + name);
  }));
}
console.log('Verified ' + modules.length + ' live JavaScript files against ' + prefix);
