// -----------------------------------------------------------------------------
// `readings` webhook: the local gateway POSTs the Kegtron readings here.
//
// Body (JSON), one reading or `{ "readings": [...] }`:
//   { "mac": "aa:bb:cc:dd:ee:ff", "port": 1, "name": "IPA",
//     "size_ml": 19000, "start_ml": 19000, "dispensed_ml": 2500 }
// Volumes are in millilitres. `name`, and `size_ml` (defaults to `start_ml`),
// are optional.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { parseReading } from './devices/keg.js';

const logger = createLogger({ name: 'readings' });

// A gateway sends a handful of ports at most.
const MAX_READINGS = 20;

/** Parse the webhook body: unusable entries are dropped, never thrown on. */
export function parseBody(body) {
  let json = body;
  if (typeof body === 'string') {
    try {
      json = JSON.parse(body);
    } catch {
      return [];
    }
  }
  const list = Array.isArray(json?.readings) ? json.readings : [json];
  return list.slice(0, MAX_READINGS).map(parseReading).filter(Boolean);
}

/** Handler of the `readings` webhook. Resolves the number of readings applied. */
export async function onReadings(gladys, registry, config, { body }) {
  const readings = parseBody(body);
  for (const reading of readings) {
    await registry.ingest(gladys, reading, config);
  }
  if (readings.length === 0) logger.warn('Webhook received no usable reading');
  return readings.length;
}
