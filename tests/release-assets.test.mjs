import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {prepareReleaseAssets} from '../lib/release-assets.mjs';

test('release paths change for transitive module edits and preserve all module bytes', () => {
  const root = mkdtempSync(join(tmpdir(), 'bidayaat-release-'));
  try {
    writeFileSync(join(root, 'bidayaat-app.js'), "import './market.js';");
    writeFileSync(join(root, 'market.js'), "export const version = 1;");
    writeFileSync(join(root, 'private.txt'), 'not a module');
    mkdirSync(join(root, 'nested'));
    const first = prepareReleaseAssets(root);
    assert.match(first, /^\/_release\/[a-f0-9]{24}$/);
    assert.equal(prepareReleaseAssets(root), first);
    assert.equal(readFileSync(join(root, first, 'bidayaat-app.js'), 'utf8'), "import './market.js';");
    assert.equal(readFileSync(join(root, first, 'market.js'), 'utf8'), "export const version = 1;");
    assert.throws(() => readFileSync(join(root, first, 'private.txt')), {code: 'ENOENT'});
    writeFileSync(join(root, 'market.js'), "export const version = 2;");
    const second = prepareReleaseAssets(root);
    assert.notEqual(second, first);
    assert.equal(readFileSync(join(root, second, 'market.js'), 'utf8'), "export const version = 2;");
    assert.equal(readFileSync(join(root, first, 'market.js'), 'utf8'), "export const version = 1;");
  } finally {
    rmSync(root, {recursive: true, force: true});
  }
});
