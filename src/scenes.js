// -----------------------------------------------------------------------------
// Scene actions, declared in the manifest `scene_actions`. The triggers are
// fired by the registry (src/devices/index.js).
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { deriveKeg } from './devices/keg.js';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  // Read the last known state of a keg into scene variables.
  async get_keg_status(gladys, { fields, registry, config }) {
    logger.info(`Scene action get_keg_status <- ${fields.device}`);
    const keg = registry.findByDeviceId(gladys, fields.device);
    if (!keg) {
      throw new Error('Unknown keg: no reading received for it yet');
    }
    const derived = deriveKeg(keg, config.low_threshold);
    return {
      remaining_ml: derived.remaining_ml,
      served_ml: derived.served_ml,
      percent: derived.percent,
      status: derived.status,
    };
  },
};
