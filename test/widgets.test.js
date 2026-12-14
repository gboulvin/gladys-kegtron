import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { WIDGETS, KEGS_WIDGET } from '../src/widgets.js';
import { buildDiscoveredDevices } from '../src/devices/index.js';
import { onReadings } from '../src/readings.js';
import { config, reading, setup } from './helpers.js';

const get = (gladys, registry) =>
  WIDGETS[KEGS_WIDGET].get(gladys, { settings: {}, language: 'en', registry, config });

test('the empty widget is valid and says it is waiting', async () => {
  const { gladys, registry } = await setup();
  const content = await get(gladys, registry);
  assert.deepEqual(validateWidgetContent(content), []);
  assert.equal(content.components[0].type, 'text');
});

test('the widget shows a live gauge and a status row per keg, within budget', async () => {
  const { gladys, registry } = await setup();
  await onReadings(gladys, registry, config, { body: reading() });
  await onReadings(gladys, registry, config, {
    body: reading({ port: 2, name: 'Stout', dispensed_ml: 18500 }),
  });
  const content = await get(gladys, registry);
  assert.deepEqual(validateWidgetContent(content), []);
  const featureIds = new Set(
    buildDiscoveredDevices(gladys, registry).flatMap((d) => d.features.map((f) => f.external_id)),
  );
  const gauges = content.components.filter((c) => c.type === 'gauge');
  assert.equal(gauges.length, 2);
  for (const g of gauges) assert.ok(featureIds.has(g.device_feature));
  const status = content.components.find((c) => c.type === 'status');
  assert.deepEqual(
    status.items.map((i) => i.color),
    ['success', 'warning'],
  );
});
