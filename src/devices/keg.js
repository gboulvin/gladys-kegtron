// -----------------------------------------------------------------------------
// Device type: KEG (one Kegtron port).
//
// A Kegtron (KT-100 one port, KT-200 two ports) only talks Bluetooth LE, which
// the sandboxed container cannot reach. A local gateway (ESP32 Bluetooth
// proxy, Raspberry Pi...) decodes the advertisements and POSTs the readings to
// the `readings` webhook (see src/readings.js). One Gladys device per port.
//
// Volumes travel in millilitres, the unit Kegtron reports.
// -----------------------------------------------------------------------------

import {
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
} from '@gladysassistant/integration-sdk';

export const DEVICE_TYPE = 'keg';

// Feature keys, kept in one place so discovery and publication agree.
export const FEATURE = {
  REMAINING: 'remaining',
  SERVED: 'served',
  SIZE: 'size',
  PERCENT: 'percent',
  STATUS: 'status',
};

export const STATUS = { OK: 'ok', LOW: 'low', EMPTY: 'empty' };

// Upper bound of any volume (a keg is at most a few hundred litres).
const MAX_ML = 1_000_000;

/** Stable platform id of a keg: the gateway's MAC and the port number. */
export function platformId({ mac, port }) {
  return `${mac}-${port}`;
}

/**
 * Derive what the user cares about from one raw reading.
 * @param {{ size_ml: number, start_ml: number, dispensed_ml: number }} reading
 * @param {number} lowThreshold percentage at or under which the keg is low
 */
export function deriveKeg(reading, lowThreshold) {
  const remaining = Math.max(reading.start_ml - reading.dispensed_ml, 0);
  const size = reading.size_ml > 0 ? reading.size_ml : reading.start_ml;
  const percent = size > 0 ? Math.min(100, Math.round((remaining / size) * 1000) / 10) : 0;
  let status = STATUS.OK;
  if (remaining <= 0) {
    status = STATUS.EMPTY;
  } else if (percent <= lowThreshold) {
    status = STATUS.LOW;
  }
  return { remaining_ml: remaining, served_ml: reading.dispensed_ml, percent, status };
}

/** Discovery payload of one keg. Every feature carries its NOT NULL columns. */
export function buildDevice(gladys, keg) {
  const ids = gladys.externalIds(DEVICE_TYPE, platformId(keg));
  const volume = (key, name, max = MAX_ML) => ({
    name,
    external_id: ids.feature(key),
    category: DEVICE_FEATURE_CATEGORIES.VOLUME_SENSOR,
    type: DEVICE_FEATURE_TYPES.VOLUME_SENSOR.DECIMAL,
    unit: DEVICE_FEATURE_UNITS.MILLILITER,
    min: 0,
    max: max,
    read_only: true,
    has_feedback: false,
    keep_history: true,
  });
  return {
    name: keg.name || `Kegtron ${keg.mac} port ${keg.port}`,
    external_id: ids.device,
    features: [
      volume(FEATURE.REMAINING, 'Remaining volume'),
      volume(FEATURE.SERVED, 'Served volume'),
      volume(FEATURE.SIZE, 'Keg size'),
      {
        ...volume(FEATURE.PERCENT, 'Remaining', 100),
        unit: DEVICE_FEATURE_UNITS.PERCENT,
      },
      {
        name: 'Keg status',
        external_id: ids.feature(FEATURE.STATUS),
        category: DEVICE_FEATURE_CATEGORIES.TEXT,
        type: DEVICE_FEATURE_TYPES.TEXT.TEXT,
        min: 0,
        max: 0,
        read_only: true,
        has_feedback: false,
        keep_history: true,
      },
    ],
  };
}

/** Publish every feature state of a keg in one call. */
export async function publishKeg(gladys, keg, derived) {
  const ids = gladys.externalIds(DEVICE_TYPE, platformId(keg));
  await gladys.publishStates([
    { device_feature_external_id: ids.feature(FEATURE.REMAINING), state: derived.remaining_ml },
    { device_feature_external_id: ids.feature(FEATURE.SERVED), state: derived.served_ml },
    { device_feature_external_id: ids.feature(FEATURE.SIZE), state: keg.size_ml },
    { device_feature_external_id: ids.feature(FEATURE.PERCENT), state: derived.percent },
    { device_feature_external_id: ids.feature(FEATURE.STATUS), text: derived.status },
  ]);
}

/**
 * Validate one raw reading from the gateway. Returns the cleaned reading, or
 * null when it is unusable: the webhook URL is the only secret, so never trust
 * the shape.
 */
export function parseReading(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const mac = typeof raw.mac === 'string' ? raw.mac.trim().toLowerCase() : '';
  if (!/^[0-9a-f]{2}([:-]?[0-9a-f]{2}){5}$/.test(mac)) return null;
  const port = Number(raw.port);
  if (!Number.isInteger(port) || port < 1 || port > 2) return null;
  const volume = (value) => {
    const n = Number(value);
    return Number.isFinite(n) && n >= 0 && n <= MAX_ML ? n : null;
  };
  const start = volume(raw.start_ml);
  const dispensed = volume(raw.dispensed_ml);
  if (start === null || dispensed === null) return null;
  const size = raw.size_ml === undefined ? start : volume(raw.size_ml);
  if (size === null) return null;
  return {
    // External ids stay stable whatever the separator the gateway uses.
    mac: mac.replace(/[:-]/g, ''),
    port,
    name: typeof raw.name === 'string' ? raw.name.trim().slice(0, 60) : '',
    size_ml: size,
    start_ml: start,
    dispensed_ml: dispensed,
  };
}
