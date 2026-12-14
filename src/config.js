// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user from the manifest
// `config_schema`. Only provides defaults and normalizes the received object,
// so the rest of the code never has to deal with `undefined`.
// -----------------------------------------------------------------------------

// MUST stay consistent with the `default` values of the manifest.
export const DEFAULT_CONFIG = {
  // A keg at or under this percentage of its size is "low".
  low_threshold: 10,
};

/**
 * Merge the user config with the defaults.
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  const threshold = Number(raw.low_threshold ?? DEFAULT_CONFIG.low_threshold);
  return {
    ...DEFAULT_CONFIG,
    ...raw,
    // Config may arrive as a string from a form; keep it in 0-100.
    low_threshold: Number.isFinite(threshold)
      ? Math.min(100, Math.max(0, threshold))
      : DEFAULT_CONFIG.low_threshold,
  };
}
