// -----------------------------------------------------------------------------
// Keg registry: the last reading of every keg port the gateway reported.
//
// Kegs are discovered, not configured: the first reading of a port makes it
// appear in Gladys' discovery list. The registry is kept under /data (the one
// writable volume) so the kegs survive a restart, until the gateway reports
// again.
// -----------------------------------------------------------------------------

import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { createLogger } from '@gladysassistant/integration-sdk';
import { DEVICE_TYPE, buildDevice, deriveKeg, platformId, publishKeg, STATUS } from './keg.js';

const logger = createLogger({ name: DEVICE_TYPE });

const DATA_DIR = process.env.DATA_DIR ?? '/data';
const DEFAULT_FILE = path.join(DATA_DIR, 'kegs.json');

// Scene trigger keys, as declared in the manifest `scene_triggers`.
export const TRIGGERS = {
  POURED: 'keg_poured',
  LOW: 'keg_low',
  EMPTY: 'keg_empty',
};
export const SCENE_TRIGGER_KEYS = Object.values(TRIGGERS);

export class KegRegistry {
  constructor(file = DEFAULT_FILE) {
    this.file = file;
    this.kegs = new Map(); // platform id -> last reading
  }

  async load() {
    try {
      const saved = JSON.parse(await readFile(this.file, 'utf8'));
      for (const keg of saved) this.kegs.set(platformId(keg), keg);
    } catch (err) {
      // No file yet is normal on first start; a corrupt one just starts empty.
      if (err.code !== 'ENOENT') logger.warn(`Cannot read ${this.file}: ${err.message}`);
    }
  }

  async save() {
    try {
      await mkdir(path.dirname(this.file), { recursive: true });
      const tmp = `${this.file}.tmp`;
      await writeFile(tmp, JSON.stringify([...this.kegs.values()]));
      await rename(tmp, this.file);
    } catch (err) {
      // Losing the cache only costs a re-discovery: never fail a reading for it.
      logger.warn(`Cannot write ${this.file}: ${err.message}`);
    }
  }

  list() {
    return [...this.kegs.values()];
  }

  /** The keg a device external_id (from a scene field or widget) points to. */
  findByDeviceId(gladys, externalId) {
    return this.list().find(
      (keg) => gladys.externalIds(DEVICE_TYPE, platformId(keg)).device === externalId,
    );
  }

  /**
   * Apply one parsed reading: publish the states, fire the scene events for
   * what changed, and remember it. A keg seen for the first time fires no
   * event (nothing to compare with).
   */
  async ingest(gladys, reading, config) {
    const key = platformId(reading);
    const previous = this.kegs.get(key);
    const isNew = previous === undefined;
    // A gateway that sends no name keeps the one already known.
    const keg = { ...reading, name: reading.name || previous?.name || '' };
    const derived = deriveKeg(keg, config.low_threshold);
    this.kegs.set(key, keg);

    if (isNew) {
      await gladys.publishDiscoveredDevices([buildDevice(gladys, keg)]);
    }
    await publishKeg(gladys, keg, derived);

    if (!isNew) {
      await this.#fireEvents(gladys, keg, previous, derived, config);
    }
    await this.save();
    return derived;
  }

  async #fireEvents(gladys, keg, previous, derived, config) {
    const device = gladys.externalIds(DEVICE_TYPE, platformId(keg)).device;
    const before = deriveKeg(previous, config.low_threshold);
    // One event per TRANSITION, never one per reading: the core admits 300
    // events a minute. `data` is flat and only keeps the declared keys.
    const data = {
      device,
      keg: keg.name || device,
      remaining_ml: derived.remaining_ml,
      percent: derived.percent,
    };
    try {
      const poured = keg.dispensed_ml - previous.dispensed_ml;
      // A smaller counter means the keg was replaced: not a pour.
      if (poured > 0) {
        await gladys.publishSceneEvent(TRIGGERS.POURED, { ...data, poured_ml: poured });
      }
      if (derived.status !== before.status) {
        if (derived.status === STATUS.LOW) {
          await gladys.publishSceneEvent(TRIGGERS.LOW, data);
        } else if (derived.status === STATUS.EMPTY) {
          await gladys.publishSceneEvent(TRIGGERS.EMPTY, data);
        }
      }
    } catch (err) {
      logger.error('Scene event publication failed', err);
    }
  }
}

export function buildDiscoveredDevices(gladys, registry) {
  return registry.list().map((keg) => buildDevice(gladys, keg));
}
