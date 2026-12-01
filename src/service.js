// -----------------------------------------------------------------------------
// The service: reads the Fröling cloud, keeps the last snapshot, publishes the
// devices, their states and the scene events.
//
// A refresh is shared: Gladys polls each boiler once a minute, and all those
// polls (plus the scene action, the widget...) end up here. They reuse the
// last snapshot while it is younger than the user's `poll_frequency`, and
// concurrent callers wait for the one request in flight.
//
// Scene events (see the manifest `scene_triggers`) come from comparing two
// snapshots. The first snapshot after a start only seeds the comparison, so a
// restart never replays old notifications.
// -----------------------------------------------------------------------------

import { createLogger, DEVICE_POLL_FREQUENCIES } from '@gladysassistant/integration-sdk';
import { hasCredentials } from './config.js';
import { createFroelingClient } from './froeling.js';
import { buildBoiler, deviceExternalId, facilityName } from './devices/boiler.js';

const logger = createLogger({ name: 'froeling' });

export const BOILER_STATUS_CHANGED_TRIGGER = 'boiler_status_changed';
export const BOILER_NOTIFICATION_TRIGGER = 'boiler_notification';

// Gladys' poll ticks drift by a few milliseconds: a refresh due within the
// next half-minute runs now, so 300 s does not slip to 360 s.
const POLL_TOLERANCE_MS = DEVICE_POLL_FREQUENCIES.EVERY_MINUTES / 2;

// The core admits 300 scene events a minute: a first sync on an account with a
// long history must not flood it.
const MAX_EVENTS_PER_REFRESH = 20;

const NOT_CONFIGURED = {
  en: 'Enter your Fröling Connect username and password.',
  fr: "Saisissez l'identifiant et le mot de passe Fröling Connect.",
  de: 'Geben Sie Benutzername und Passwort von Fröling Connect ein.',
  es: 'Introduzca el usuario y la contraseña de Fröling Connect.',
};
const STATUS_MESSAGES = {
  config: NOT_CONFIGURED,
  auth: {
    en: 'Fröling refused the username or password.',
    fr: "Fröling a refusé l'identifiant ou le mot de passe.",
    de: 'Fröling hat Benutzername oder Passwort abgelehnt.',
    es: 'Fröling ha rechazado el usuario o la contraseña.',
  },
  network: {
    en: 'The Fröling cloud is unreachable, retrying.',
    fr: 'Le cloud Fröling est injoignable, nouvelle tentative en cours.',
    de: 'Die Fröling-Cloud ist nicht erreichbar, neuer Versuch läuft.',
    es: 'La nube de Fröling no responde, se reintentará.',
  },
};

export function createService(gladys, { createClient = createFroelingClient } = {}) {
  let client = null;
  let clientKey = null;
  let snapshot = null;
  let inflight = null;
  let lastStatuses = null; // Map facilityId -> status, null until the first snapshot
  let seenNotifications = null; // Set of notification ids, null until the first snapshot

  function clientFor(config) {
    const key = `${config.username}\u0000${config.password}`;
    if (!client || key !== clientKey) {
      client = createClient({ username: config.username, password: config.password });
      clientKey = key;
      // Other credentials, other account: forget the comparison baseline.
      snapshot = null;
      lastStatuses = null;
      seenNotifications = null;
    }
    return client;
  }

  async function fetchSnapshot(config) {
    const api = clientFor(config);
    const facilities = await api.listFacilities();
    const boilers = [];
    for (const facility of facilities) {
      const components = [];
      let failure = null;
      const list = await api.listComponents(facility.facilityId);
      for (const entry of list) {
        try {
          components.push(await api.getComponent(facility.facilityId, entry.componentId));
        } catch (err) {
          // One broken component must not hide the others.
          failure = err;
          logger.warn(`Component ${entry.componentId} skipped: ${err.message}`);
        }
      }
      if (list.length > 0 && components.length === 0) {
        throw failure;
      }
      const { device, values } = buildBoiler(gladys, facility, components);
      boilers.push({
        facilityId: facility.facilityId,
        name: facilityName(facility),
        status: facility.status ? String(facility.status) : null,
        externalId: device.external_id,
        device,
        values,
      });
    }
    let notifications = [];
    try {
      notifications = await api.listNotifications();
    } catch (err) {
      // Alerts are a bonus: the sensors still refresh without them.
      logger.warn(`Notifications unavailable: ${err.message}`);
    }
    return { at: Date.now(), boilers, notifications };
  }

  async function publishStates(next) {
    const states = [];
    for (const boiler of next.boilers) {
      for (const [featureId, value] of boiler.values) {
        // Text features carry a `text`, numeric ones a `state`.
        states.push(
          typeof value === 'string'
            ? { device_feature_external_id: featureId, text: value }
            : { device_feature_external_id: featureId, state: value },
        );
      }
    }
    // The core takes 100 states per request.
    for (let i = 0; i < states.length; i += 100) {
      try {
        await gladys.publishStates(states.slice(i, i + 100));
      } catch (err) {
        logger.warn(`State publication failed: ${err.message}`);
      }
    }
  }

  async function fireEvents(next) {
    const events = [];
    const statuses = new Map(next.boilers.map((b) => [String(b.facilityId), b.status]));
    if (lastStatuses) {
      for (const boiler of next.boilers) {
        const previous = lastStatuses.get(String(boiler.facilityId));
        if (previous !== undefined && previous !== boiler.status && boiler.status) {
          events.push([
            BOILER_STATUS_CHANGED_TRIGGER,
            {
              device: boiler.externalId,
              name: boiler.name,
              status: boiler.status,
              previous_status: previous ?? '',
            },
          ]);
        }
      }
    }
    lastStatuses = statuses;

    const ids = new Set(next.notifications.map((n) => n.id));
    if (seenNotifications) {
      for (const n of next.notifications) {
        if (seenNotifications.has(n.id)) {
          continue;
        }
        const boiler = next.boilers.find((b) => String(b.facilityId) === String(n.facilityId));
        events.push([
          BOILER_NOTIFICATION_TRIGGER,
          {
            device: boiler?.externalId ?? '',
            name: boiler?.name ?? String(n.facilityName ?? ''),
            type: String(n.notificationType ?? 'INFO').toUpperCase(),
            subject: String(n.subject ?? '').slice(0, 200),
            notification_id: Number(n.id) || 0,
          },
        ]);
      }
    }
    seenNotifications = ids;

    for (const [key, data] of events.slice(0, MAX_EVENTS_PER_REFRESH)) {
      try {
        await gladys.publishSceneEvent(key, data);
      } catch (err) {
        logger.warn(`Scene event ${key} failed: ${err.message}`);
      }
    }
  }

  async function reportStatus(connected, kind) {
    try {
      await gladys.setConnectionStatus(connected, connected ? undefined : STATUS_MESSAGES[kind]);
    } catch (err) {
      logger.debug(`setConnectionStatus failed: ${err.message}`);
    }
  }

  async function doRefresh(config) {
    if (!hasCredentials(config)) {
      await reportStatus(false, 'config');
      const error = new Error(NOT_CONFIGURED.en);
      error.kind = 'config';
      throw error;
    }
    try {
      const next = await fetchSnapshot(config);
      snapshot = next;
      await reportStatus(true);
      await publishStates(next);
      await fireEvents(next);
      return next;
    } catch (err) {
      if (err.kind) {
        await reportStatus(false, err.kind);
      }
      throw err;
    }
  }

  return {
    /**
     * The snapshot of the cloud, refreshed when older than `poll_frequency`
     * (or when `force` is set). Throws when the cloud cannot be read.
     */
    async refresh(config, { force = false } = {}) {
      const due =
        !snapshot || Date.now() - snapshot.at >= config.poll_frequency * 1000 - POLL_TOLERANCE_MS;
      if (!force && !due) {
        return snapshot;
      }
      if (!inflight) {
        inflight = doRefresh(config).finally(() => {
          inflight = null;
        });
      }
      return inflight;
    },

    /** The last snapshot, or null before the first successful read. */
    getSnapshot() {
      return snapshot;
    },

    /** The discovery payload of the last snapshot. */
    getDevices() {
      return (snapshot?.boilers ?? []).map((boiler) => boiler.device);
    },

    /** Count of the notifications the cloud still marks unread. */
    unreadNotifications() {
      return (snapshot?.notifications ?? []).filter((n) => n.unread).length;
    },

    deviceExternalId: (facilityId) => deviceExternalId(gladys, facilityId),
  };
}
