import {createHash} from 'node:crypto';
import {mkdirSync, readFileSync, readdirSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';

// Native ES modules resolve relative imports against the importing module's URL.
// Version the directory, so lazy imports and their dependencies share one release.
export function prepareReleaseAssets(publicDirectory) {
  const files = readdirSync(publicDirectory, {withFileTypes: true})
    .filter(entry => entry.isFile() && entry.name.endsWith('.js'))
    .map(entry => entry.name).sort()
    .map(name => ({name, bytes: readFileSync(join(publicDirectory, name))}));
  if (!files.some(file => file.name === 'bidayaat-app.js')) {
    throw new Error('Missing application entry point');
  }
  const digest = createHash('sha256');
  for (const {name, bytes} of files) {
    digest.update(name + '\0' + bytes.length + '\0');
    digest.update(bytes);
  }
  const version = digest.digest('hex').slice(0, 24);
  const directory = join(publicDirectory, '_release', version);
  mkdirSync(directory, {recursive: true});
  for (const {name, bytes} of files) writeFileSync(join(directory, name), bytes);
  return '/_release/' + version;
}
