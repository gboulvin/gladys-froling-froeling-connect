// -----------------------------------------------------------------------------
// Entry point of the Gladys external integration "Fröling (froeling-connect)".
//
// SDK wiring only: the handlers are registered BEFORE connect(); the logic
// lives in src/ (cloud client, service, devices, scenes, widgets).
//
// Environment variables provided by the Gladys supervisor (read by the SDK):
// GLADYS_HOST_API_URL, GLADYS_INTEGRATION_TOKEN, GLADYS_INTEGRATION_SELECTOR.
// -----------------------------------------------------------------------------

import { GladysIntegration, logger } from '@gladysassistant/integration-sdk';
import { normalizeConfig } from './src/config.js';
import { createService } from './src/service.js';
import { createSceneActions } from './src/scenes.js';
import { createWidgets, refreshWidgets } from './src/widgets.js';
import { testConnection } from './src/actions.js';
import { isBoilerExternalId } from './src/devices/index.js';

const gladys = new GladysIntegration();
const service = createService(gladys);
const sceneActions = createSceneActions(service);
const widgets = createWidgets(service);

// Current configuration (hot-reloaded via onConfigUpdated).
let config = normalizeConfig();

// Read the cloud and publish the boilers it reports (idempotent upsert).
async function syncDevices() {
  await service.refresh(config, { force: true });
  await gladys.publishDiscoveredDevices(service.getDevices());
  refreshWidgets(gladys, widgets);
}

// --- Discovery: Gladys asks for the list of devices --------------------------
gladys.onScanRequest(async () => {
  logger.info('onScanRequest -> reading the Fröling cloud');
  await syncDevices();
});

// --- Polling: Gladys asks to refresh a device --------------------------------
// All the polls share one cloud read (see src/service.js).
gladys.onPoll(async (device) => {
  if (!isBoilerExternalId(gladys, device.external_id)) {
    return;
  }
  await service.refresh(config);
});

// --- Manifest action: "Test the connection" button ---------------------------
gladys.onAction('test_connection', () => testConnection(service, config));

// --- Scene actions and widgets -----------------------------------------------
for (const [actionKey, handler] of Object.entries(sceneActions)) {
  gladys.onSceneAction(actionKey, (fields) => handler(gladys, { fields, config }));
}
for (const [widgetKey, widget] of Object.entries(widgets)) {
  gladys.onWidgetGet(widgetKey, (request) => widget.get(gladys, { ...request, config }));
  gladys.onWidgetAction(widgetKey, (actionKey, params, { settings }) =>
    widget.action(gladys, { actionKey, params, settings, config }),
  );
}

// --- Configuration updated by the user ---------------------------------------
gladys.onConfigUpdated(async (newConfig) => {
  logger.info('onConfigUpdated -> new configuration received');
  config = normalizeConfig(newConfig);
  await syncDevices().catch((err) =>
    logger.warn(`Sync after configuration failed: ${err.message}`),
  );
});

// --- Connection lifecycle ----------------------------------------------------
gladys.on('connected', async () => {
  try {
    config = normalizeConfig(await gladys.getConfig());
    await syncDevices();
  } catch (err) {
    // The service already reported the connection status; the next poll retries.
    logger.error(`Post-connection initialization failed: ${err.message}`);
  }
});

// --- Graceful shutdown -------------------------------------------------------
gladys.handleShutdown((signal) => {
  logger.info(`Received ${signal} -> graceful shutdown`);
});

// --- Startup -----------------------------------------------------------------
logger.info('Starting the Fröling (froeling-connect) integration...');
gladys.connect().catch((err) => {
  logger.error('Initial connection failed', err);
  process.exit(1);
});
