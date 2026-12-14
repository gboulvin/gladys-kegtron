import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { onReadings } from '../src/readings.js';
import { config, reading, setup } from './helpers.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);

test('get_keg_status returns exactly the declared outputs', async () => {
  const { gladys, registry } = await setup();
  await onReadings(gladys, registry, config, { body: reading({ dispensed_ml: 4750 }) });
  const device = gladys.fake.discoveredDevices[0].external_id;
  const out = await SCENE_ACTIONS.get_keg_status(gladys, {
    fields: { device },
    registry,
    config,
  });
  assert.deepEqual(out, { remaining_ml: 14250, served_ml: 4750, percent: 75, status: 'ok' });
  const declared = manifest.scene_actions[0].outputs.map((o) => o.key);
  assert.deepEqual(Object.keys(out).sort(), declared.sort());
});

test('get_keg_status fails for an unknown keg', async () => {
  const { gladys, registry } = await setup();
  await assert.rejects(
    SCENE_ACTIONS.get_keg_status(gladys, { fields: { device: 'nope' }, registry, config }),
    /Unknown keg/,
  );
});

test('trigger data keys are all declared as fields or variables', async () => {
  const { gladys, registry } = await setup();
  await onReadings(gladys, registry, config, { body: reading() });
  await onReadings(gladys, registry, config, { body: reading({ dispensed_ml: 19000 }) });
  for (const { key, data } of gladys.fake.sceneEvents) {
    const trigger = manifest.scene_triggers.find((t) => t.key === key);
    const known = [...trigger.fields, ...trigger.variables].map((f) => f.key);
    for (const k of Object.keys(data)) assert.ok(known.includes(k), `${key}.${k}`);
  }
});
