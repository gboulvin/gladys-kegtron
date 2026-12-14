// -----------------------------------------------------------------------------
// Dashboard widget `kegs`: one live gauge and a status row per keg.
// -----------------------------------------------------------------------------

import { WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { DEVICE_TYPE, FEATURE, STATUS, deriveKeg, platformId } from './devices/keg.js';

export const KEGS_WIDGET = 'kegs';

// Gauge and status labels are capped (24 / 40 characters) by the core.
const STATUS_ROW = {
  [STATUS.OK]: {
    value: { en: 'OK', fr: 'OK', de: 'OK', es: 'OK' },
    color: WIDGET_COLORS.SUCCESS,
  },
  [STATUS.LOW]: {
    value: { en: 'Low', fr: 'Bientôt vide', de: 'Fast leer', es: 'Casi vacío' },
    color: WIDGET_COLORS.WARNING,
  },
  [STATUS.EMPTY]: {
    value: { en: 'Empty', fr: 'Vide', de: 'Leer', es: 'Vacío' },
    color: WIDGET_COLORS.DANGER,
  },
};

// Core limit: 1-10 rows in a status component.
const MAX_KEGS = 10;

export const WIDGETS = {
  [KEGS_WIDGET]: {
    async get(gladys, { registry, config }) {
      const kegs = registry.list().slice(0, MAX_KEGS);
      if (kegs.length === 0) {
        return {
          ttl_seconds: 300,
          components: [
            {
              type: 'text',
              text: {
                en: 'No keg yet: waiting for the first reading from your gateway.',
                fr: "Aucun fût pour l'instant : en attente de la première mesure de la passerelle.",
                de: 'Noch kein Fass: Warten auf die erste Messung des Gateways.',
                es: 'Aún no hay barril: esperando la primera lectura de la pasarela.',
              },
            },
          ],
        };
      }
      const components = kegs.map((keg) => ({
        // Live: follows the published states, no TTL involved.
        type: 'gauge',
        label: (keg.name || `${keg.mac} #${keg.port}`).slice(0, 24),
        min: 0,
        max: 100,
        unit: '%',
        device_feature: gladys.externalIds(DEVICE_TYPE, platformId(keg)).feature(FEATURE.PERCENT),
      }));
      components.push({
        type: 'status',
        items: kegs.map((keg) => ({
          label: (keg.name || `${keg.mac} #${keg.port}`).slice(0, 40),
          icon: 'beer',
          ...STATUS_ROW[deriveKeg(keg, config.low_threshold).status],
        })),
      });
      return { ttl_seconds: 300, components };
    },
  },
};

/** Ask the core to re-pull the widgets now (after a status change). */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
