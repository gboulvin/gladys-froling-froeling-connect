// -----------------------------------------------------------------------------
// Device registry helpers. The integration has a single device type (the
// boiler, see boiler.js) whose devices are discovered from the Fröling cloud.
// -----------------------------------------------------------------------------

import { DEVICE_TYPE } from './boiler.js';

/** True when an external_id is one of a boiler device or of one of its features. */
export function isBoilerExternalId(gladys, externalId) {
  const prefix = gladys.externalIds(DEVICE_TYPE, '').device;
  return typeof externalId === 'string' && externalId.startsWith(prefix);
}
