import { readFileSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';

// Run through "npm version patch" (or minor/major). npm updates package.json
// and its lock file. The GitHub draft is created after you commit and push.
const read = file => JSON.parse(readFileSync(file, 'utf8'));
const write = (file, value) => writeFileSync(file, JSON.stringify(value, null, 2) + '\n');
const manifest = read('manifest.json');
const versions = read('versions.json');
const next = process.env.npm_package_version;
assert.match(next, /^\d+\.\d+\.\d+$/, 'Choose a stable version such as 1.0.1');
assert.equal(read('package.json').version, next);
assert.ok(!Object.hasOwn(versions, next), 'Version already recorded');
manifest.version = next;
versions[next] = manifest.minAppVersion;
write('manifest.json', manifest);
write('versions.json', versions);
