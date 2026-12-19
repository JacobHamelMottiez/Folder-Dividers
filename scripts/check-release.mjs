import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { Script } from 'node:vm';

const read = name => readFileSync(new URL('../' + name, import.meta.url), 'utf8');
const json = name => JSON.parse(read(name));
const manifest = json('manifest.json');
const pkg = json('package.json');
const lock = json('package-lock.json');
const versions = json('versions.json');
const semver = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;

for (const key of ['name', 'id', 'author', 'description', 'version', 'minAppVersion']) {
  assert.ok(typeof manifest[key] === 'string' && manifest[key].trim(), 'Missing ' + key);
}
assert.match(manifest.id, /^[a-z]+(-[a-z]+)*$/);
assert.doesNotMatch(manifest.id, /obsidian|plugin$/);
assert.doesNotMatch(manifest.name, /obsidian|\bplugin\b/i);
assert.ok(manifest.description.endsWith('.') && manifest.description.length <= 250);
assert.equal(typeof manifest.isDesktopOnly, 'boolean');
assert.match(manifest.version, semver);
assert.match(manifest.minAppVersion, semver);
assert.equal(versions[manifest.version], manifest.minAppVersion, 'Update versions.json');
for (const info of [pkg, lock, lock.packages['']]) {
  assert.equal(info.name, manifest.id);
  assert.equal(info.version, manifest.version);
}
for (const file of ['README.md', 'LICENSE', 'RELEASE.md', 'styles.css']) {
  assert.ok(read(file).trim(), 'Empty file ' + file);
}
const bundle = read('main.js');
assert.ok(bundle.includes('module.exports'), 'Missing CommonJS entry point');
assert.doesNotMatch(bundle, /sourceMappingURL=data:/, 'Use a production build');
new Script(bundle, { filename: 'main.js' });
console.log(manifest.name, manifest.version, 'release files checked');
