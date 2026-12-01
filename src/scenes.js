// -----------------------------------------------------------------------------
// Scene actions (SDK v0.14+, Gladys 5.1+): operations a scene author places in
// a scene, declared in the manifest `scene_actions` and handled here by key.
// index.js registers every entry with `gladys.onSceneAction(key, ...)`.
//
// Scene TRIGGERS are the other direction ("this happened"): they are fired by
// the service when two cloud snapshots differ, see src/service.js.
//
// Rules: `fields` arrive resolved; resolve an object of the declared scalar
// `outputs`; throwing fails THIS action only; never fire a scene event as a
// consequence of an action (a scene bound to it would loop).
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';

const logger = createLogger({ name: 'scenes' });

export function createSceneActions(service) {
  return {
    // Read the Fröling cloud now instead of waiting for the next poll. The ack
    // is awaited under the action's `timeout_seconds` (60 s in the manifest).
    async refresh_data(gladys, { config }) {
      logger.info('Scene action refresh_data');
      const snapshot = await service.refresh(config, { force: true });
      return {
        devices: snapshot.boilers.length,
        unread_notifications: service.unreadNotifications(),
      };
    },
  };
}
