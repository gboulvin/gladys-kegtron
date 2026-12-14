import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { buildDevice, deriveKeg, parseReading, STATUS } from '../src/devices/keg.js';
import { KegRegistry, buildDiscoveredDevices } from '../src/devices/index.js';
import { config, reading, setup } from './helpers.js';

test('deriveKeg computes remaining, percent and status', () => {
  const r = parseReading(reading({ dispensed_ml: 9500 }));
  assert.deepEqual(deriveKeg(r, 10), {
    remaining_ml: 9500,
    served_ml: 9500,
    percent: 50,
    status: STATUS.OK,
  });
  assert.equal(deriveKeg(parseReading(reading({ dispensed_ml: 17500 })), 10).status, STATUS.LOW);
  assert.equal(deriveKeg(parseReading(reading({ dispensed_ml: 19000 })), 10).status, STATUS.EMPTY);
  assert.equal(deriveKeg(parseReading(reading({ dispensed_ml: 25000 })), 10).remaining_ml, 0);
});

test('parseReading cleans the mac and refuses unusable readings', () => {
  assert.equal(parseReading(reading()).mac, 'aabbccddee01');
  assert.equal(parseReading(reading({ size_ml: undefined })).size_ml, 19000);
  for (const bad of [
    null,
    'x',
    reading({ mac: 'nope' }),
    reading({ port: 3 }),
    reading({ start_ml: -1 }),
    reading({ dispensed_ml: 'abc' }),
    reading({ dispensed_ml: 1e12 }),
  ]) {
    assert.equal(parseReading(bad), null);
  }
});

test('Gladys accepts the discovery payload, features carry their columns', async () => {
  const { gladys } = await setup();
  const device = buildDevice(gladys, parseReading(reading()));
  await gladys.publishDiscoveredDevices([device]);
  assert.equal(gladys.fake.discoveredDevices.length, 1);
  assert.equal(device.features.length, 5);
  for (const f of device.features) {
    assert.ok(f.name);
    assert.ok(Number.isFinite(f.min) && Number.isFinite(f.max) && f.min <= f.max);
    assert.equal(typeof f.read_only, 'boolean');
    assert.equal(typeof f.has_feedback, 'boolean');
  }
});

test('external ids depend on the mac and port only, not on the name', async () => {
  const { gladys } = await setup();
  const a = buildDevice(gladys, parseReading(reading({ name: 'IPA' })));
  const b = buildDevice(gladys, parseReading(reading({ name: 'Stout' })));
  const c = buildDevice(gladys, parseReading(reading({ port: 2 })));
  assert.equal(a.external_id, b.external_id);
  assert.notEqual(a.external_id, c.external_id);
});

test('the registry survives a restart', async () => {
  const { gladys, registry, file } = await setup();
  await registry.ingest(gladys, parseReading(reading()), config);
  assert.ok(JSON.parse(await readFile(file, 'utf8')).length === 1);
  const again = new KegRegistry(file);
  await again.load();
  assert.equal(buildDiscoveredDevices(gladys, again).length, 1);
});

test('a missing or corrupt registry file starts empty', async () => {
  const { registry, file } = await setup();
  await registry.load();
  assert.equal(registry.list().length, 0);
  const { writeFile } = await import('node:fs/promises');
  await writeFile(file, '{not json');
  await registry.load();
  assert.equal(registry.list().length, 0);
});
