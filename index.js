// -----------------------------------------------------------------------------
// Entry point of the Kegtron integration: SDK wiring only, handlers registered
// before connect(). The logic lives in src/.
//
// The SDK reads GLADYS_HOST_API_URL, GLADYS_INTEGRATION_TOKEN and
// GLADYS_INTEGRATION_SELECTOR from the environment by itself.
// -----------------------------------------------------------------------------

import { GladysIntegration, logger } from '@gladysassistant/integration-sdk';
import { normalizeConfig } from './src/config.js';
import { KegRegistry, buildDiscoveredDevices } from './src/devices/index.js';
import { onReadings } from './src/readings.js';
import { SCENE_ACTIONS } from './src/scenes.js';
import { WIDGETS, refreshWidgets } from './src/widgets.js';

const gladys = new GladysIntegration();
const registry = new KegRegistry();
let config = normalizeConfig();

// Discovery: the kegs the gateway reported so far.
gladys.onScanRequest(async () => {
  await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, registry));
});

// The gateway POSTs the readings here, relayed by Gladys Plus.
gladys.onWebhook('readings', async ({ body }) => {
  const applied = await onReadings(gladys, registry, config, { body });
  if (applied > 0) refreshWidgets(gladys);
});

for (const [key, handler] of Object.entries(SCENE_ACTIONS)) {
  gladys.onSceneAction(key, (fields) => handler(gladys, { fields, registry, config }));
}

for (const [key, widget] of Object.entries(WIDGETS)) {
  gladys.onWidgetGet(key, (request) => widget.get(gladys, { ...request, registry, config }));
}

gladys.onConfigUpdated(async (newConfig) => {
  config = normalizeConfig(newConfig);
  refreshWidgets(gladys);
});

gladys.on('connected', async () => {
  try {
    config = normalizeConfig(await gladys.getConfig());
    await registry.load();
    const devices = buildDiscoveredDevices(gladys, registry);
    if (devices.length > 0) await gladys.publishDiscoveredDevices(devices);
    refreshWidgets(gladys);
    await gladys.setConnectionStatus(true);
  } catch (err) {
    logger.error('Post-connection initialization failed', err);
    await gladys
      .setConnectionStatus(false, {
        en: 'Initialization failed, check the integration logs.',
        fr: "L'initialisation a échoué, consultez les logs de l'intégration.",
        de: 'Initialisierung fehlgeschlagen, prüfen Sie die Logs der Integration.',
        es: 'La inicialización falló, revise los registros de la integración.',
      })
      .catch(() => {});
  }
});

gladys.handleShutdown((signal) => {
  logger.info(`Received ${signal} -> graceful shutdown`);
});

logger.info('Starting the Kegtron integration...');
gladys.connect().catch((err) => {
  logger.error('Initial connection failed', err);
  process.exit(1);
});
