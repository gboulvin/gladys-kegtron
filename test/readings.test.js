import { test } from 'node:test';
import assert from 'node:assert/strict';
import { onReadings, parseBody } from '../src/readings.js';
import { config, reading, setup } from './helpers.js';

const sceneKeys = (gladys) => gladys.fake.sceneEvents.map((e) => e.key);

test('the first reading discovers the keg and publishes its states, no event', async () => {
  const { gladys, registry } = await setup();
  const applied = await onReadings(gladys, registry, config, { body: JSON.stringify(reading()) });
  assert.equal(applied, 1);
  assert.equal(gladys.fake.discoveredDevices.length, 1);
  assert.equal(gladys.fake.states.length, 5);
  assert.deepEqual(sceneKeys(gladys), []);
});

test('a webhook relayed by Gladys Plus reaches the handler', async () => {
  const { gladys, registry } = await setup();
  gladys.onWebhook('readings', ({ body }) => onReadings(gladys, registry, config, { body }));
  await gladys.fake.webhook('readings', { method: 'POST', body: reading() });
  assert.equal(registry.list().length, 1);
});

test('a pour fires keg_poured once with the poured volume', async () => {
  const { gladys, registry } = await setup();
  await onReadings(gladys, registry, config, { body: reading() });
  await onReadings(gladys, registry, config, { body: reading({ dispensed_ml: 1500 }) });
  await onReadings(gladys, registry, config, { body: reading({ dispensed_ml: 1500 }) });
  assert.deepEqual(sceneKeys(gladys), ['keg_poured']);
  assert.equal(gladys.fake.sceneEvents[0].data.poured_ml, 500);
  assert.equal(gladys.fake.sceneEvents[0].data.keg, 'IPA');
});

test('crossing the threshold fires keg_low once, then keg_empty once', async () => {
  const { gladys, registry } = await setup();
  await onReadings(gladys, registry, config, { body: reading() });
  await onReadings(gladys, registry, config, { body: reading({ dispensed_ml: 17500 }) });
  await onReadings(gladys, registry, config, { body: reading({ dispensed_ml: 18000 }) });
  await onReadings(gladys, registry, config, { body: reading({ dispensed_ml: 19000 }) });
  assert.deepEqual(sceneKeys(gladys), [
    'keg_poured',
    'keg_low',
    'keg_poured',
    'keg_poured',
    'keg_empty',
  ]);
});

test('a replaced keg (counter back to 0) fires no pour', async () => {
  const { gladys, registry } = await setup();
  await onReadings(gladys, registry, config, { body: reading({ dispensed_ml: 19000 }) });
  await onReadings(gladys, registry, config, { body: reading({ dispensed_ml: 0 }) });
  assert.deepEqual(sceneKeys(gladys), []);
  assert.equal(gladys.fake.states.at(-1).text, 'ok');
});

test('scene events only carry flat primitive data', async () => {
  const { gladys, registry } = await setup();
  await onReadings(gladys, registry, config, { body: reading() });
  await onReadings(gladys, registry, config, { body: reading({ dispensed_ml: 1500 }) });
  for (const value of Object.values(gladys.fake.sceneEvents[0].data)) {
    assert.ok(['string', 'number'].includes(typeof value));
  }
});

test('parseBody accepts a list, a bad JSON string, and drops bad entries', () => {
  assert.equal(parseBody({ readings: [reading(), reading({ port: 2 }), { mac: 'x' }] }).length, 2);
  assert.deepEqual(parseBody('{nope'), []);
  assert.deepEqual(parseBody(undefined), []);
});

test('an unusable body applies nothing', async () => {
  const { gladys, registry } = await setup();
  assert.equal(await onReadings(gladys, registry, config, { body: 'junk' }), 0);
  assert.equal(gladys.fake.discoveredDevices.length, 0);
});
