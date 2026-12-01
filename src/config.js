// -----------------------------------------------------------------------------
// Integration configuration.
//
// Filled in by the user in Gladys from the `config_schema` of the manifest. The
// SDK fetches it (`gladys.getConfig()`) and notifies every change
// (`gladys.onConfigUpdated()`). This module provides the defaults and
// normalizes the received object so the rest of the code never meets
// `undefined`.
// -----------------------------------------------------------------------------

// MUST stay consistent with the `default` values of the manifest.
export const DEFAULT_CONFIG = {
  // Seconds between two reads of the Fröling cloud. Gladys polls at most once a
  // minute: slower intervals are applied by skipping the refreshes.
  poll_frequency: 300,
};

export const MIN_POLL_FREQUENCY = 60;

/**
 * Merge the user config with the defaults.
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  const frequency = Number(raw.poll_frequency ?? DEFAULT_CONFIG.poll_frequency);
  return {
    ...DEFAULT_CONFIG,
    ...raw,
    username: typeof raw.username === 'string' ? raw.username.trim() : '',
    password: typeof raw.password === 'string' ? raw.password : '',
    // Never poll the cloud faster than once a minute, whatever the form sent.
    poll_frequency: Number.isFinite(frequency)
      ? Math.max(frequency, MIN_POLL_FREQUENCY)
      : DEFAULT_CONFIG.poll_frequency,
  };
}

/** True when the credentials needed to reach the Fröling cloud are filled in. */
export function hasCredentials(config) {
  return Boolean(config.username && config.password);
}
