// Consistency checks between `gladys-assistant-integration.json` and the code.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { SCENE_TRIGGER_KEYS } from '../src/devices/index.js';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { WIDGETS } from '../src/widgets.js';
import { DEFAULT_CONFIG } from '../src/config.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const pkg = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));

const LANGS = ['en', 'fr', 'de', 'es'];
const keysOf = (list) => (list ?? []).map((entry) => entry.key);

// Every multi-language object of the manifest: { en, fr, de, es, ... }.
function collectTexts(node, found = []) {
  if (Array.isArray(node)) {
    node.forEach((child) => collectTexts(child, found));
  } else if (node && typeof node === 'object') {
    if (typeof node.en === 'string') found.push(node);
    else Object.values(node).forEach((child) => collectTexts(child, found));
  }
  return found;
}

test('every text of the manifest exists in en, fr, de and es', () => {
  const texts = collectTexts(manifest);
  assert.ok(texts.length > 20);
  for (const text of texts) {
    for (const lang of LANGS) {
      assert.ok(text[lang]?.length > 0, `missing "${lang}" in ${JSON.stringify(text)}`);
    }
  }
});

test('the catalog description holds 10 to 100 characters per language', () => {
  for (const lang of LANGS) {
    const text = manifest.description[lang];
    assert.ok(text.length >= 10 && text.length <= 100, `description.${lang}: ${text.length}`);
  }
});

test('the integration is local and declares its readings webhook', () => {
  assert.deepEqual(manifest.transports, ['local']);
  assert.equal(manifest.countries, undefined, 'the service is not limited to some countries');
  assert.deepEqual(keysOf(manifest.webhooks), ['readings']);
});

test('the template examples are gone', () => {
  assert.equal(manifest.actions, undefined);
  for (const key of ['latitude', 'longitude', 'unit', 'poll_frequency']) {
    assert.ok(!keysOf(manifest.config_schema).includes(key));
  }
});

test('categories and capability fields require a recent enough Gladys', () => {
  const [major, minor] = manifest.gladys_version
    .match(/(\d+)\.(\d+)\.\d+/)
    .slice(1)
    .map(Number);
  assert.ok(major > 5 || (major === 5 && minor >= 1), manifest.gladys_version);
});

test('every scene_actions key has a handler, and vice versa', () => {
  assert.deepEqual(keysOf(manifest.scene_actions).sort(), Object.keys(SCENE_ACTIONS).sort());
});

test('every widgets key has a content handler, and vice versa', () => {
  assert.deepEqual(keysOf(manifest.widgets).sort(), Object.keys(WIDGETS).sort());
});

test('every scene trigger the code fires is declared, and vice versa', () => {
  assert.deepEqual(keysOf(manifest.scene_triggers).sort(), [...SCENE_TRIGGER_KEYS].sort());
});

test('config_schema defaults stay consistent with DEFAULT_CONFIG', () => {
  for (const field of manifest.config_schema) {
    if (field.default !== undefined) {
      assert.equal(DEFAULT_CONFIG[field.key], field.default, field.key);
    }
  }
});

test('placeholders are multi-language objects', () => {
  for (const field of manifest.config_schema.filter((f) => f.placeholder !== undefined)) {
    assert.equal(typeof field.placeholder, 'object', field.key);
  }
});

test('the manifest version is the package version, and the image is tagged with it', () => {
  assert.equal(manifest.version, pkg.version);
  assert.ok(manifest.docker_image.endsWith(`:${manifest.version}`));
});
