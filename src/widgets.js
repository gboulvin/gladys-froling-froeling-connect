// -----------------------------------------------------------------------------
// Dashboard widgets (SDK v0.14+, Gladys 5.1+). The integration returns a
// DECLARATIVE content (text, value, status, button...) that the core renders
// with its own theme and translations. See the SDK README for the vocabulary
// and the budget; the tests check the content with `validateWidgetContent`.
//
// Each entry of the object returned by createWidgets is keyed by the widget
// `key` of the manifest and exposes `get` (content) and `action` (a tapped
// `button`).
// -----------------------------------------------------------------------------

import {
  createLogger,
  DEVICE_FEATURE_CATEGORIES,
  WIDGET_COLORS,
  WIDGET_TEXT_VARIANTS,
} from '@gladysassistant/integration-sdk';

const logger = createLogger({ name: 'widgets' });

export const BOILER_STATUS_WIDGET = 'boiler_status';
const ACTIONS = { REFRESH: 'refresh' };

const MAX_BOILERS = 2;
const MAX_TILES_PER_BOILER = 3;

const clip = (text, length) => String(text).slice(0, length);

export function createWidgets(service) {
  return {
    [BOILER_STATUS_WIDGET]: {
      async get(gladys, { config }) {
        logger.debug(`onWidgetGet <- ${BOILER_STATUS_WIDGET}`);
        let snapshot = service.getSnapshot();
        if (!snapshot) {
          try {
            snapshot = await service.refresh(config);
          } catch (err) {
            logger.warn(`Widget without data: ${err.message}`);
            // Say what is wrong rather than showing an empty tile.
            return {
              ttl_seconds: 60,
              components: [
                {
                  type: 'text',
                  text: {
                    en: 'Fröling cloud not reachable: check the integration settings.',
                    fr: 'Cloud Fröling injoignable : vérifiez la configuration de l’intégration.',
                    de: 'Fröling-Cloud nicht erreichbar: Einstellungen der Integration prüfen.',
                    es: 'Nube de Fröling no accesible: revise la configuración de la integración.',
                  },
                },
              ],
            };
          }
        }

        const components = [];
        const statusRows = [];
        for (const boiler of snapshot.boilers.slice(0, MAX_BOILERS)) {
          components.push({
            type: 'text',
            text: clip(boiler.name, 40),
            variant: WIDGET_TEXT_VARIANTS.HEADING,
          });
          // Device-bound tiles are LIVE: they follow the published states.
          const temperatures = boiler.device.features
            .filter((feature) => feature.category === DEVICE_FEATURE_CATEGORIES.TEMPERATURE_SENSOR)
            .slice(0, MAX_TILES_PER_BOILER);
          for (const feature of temperatures) {
            components.push({
              type: 'value',
              label: clip(feature.name.split(' - ').pop(), 24),
              icon: 'thermometer',
              device_feature: feature.external_id,
            });
          }
          if (boiler.status) {
            // One status list per content: the rows are gathered below.
            statusRows.push({
              label: clip(boiler.name, 24),
              icon: 'activity',
              value: clip(boiler.status, 40),
              color: WIDGET_COLORS.NEUTRAL,
            });
          }
        }

        const unread = service.unreadNotifications();
        statusRows.push({
          label: {
            en: 'Unread notifications',
            fr: 'Notifications non lues',
            de: 'Ungelesene Meldungen',
            es: 'Avisos sin leer',
          },
          icon: 'bell',
          value: unread,
          color: unread > 0 ? WIDGET_COLORS.WARNING : WIDGET_COLORS.SUCCESS,
        });
        components.push({ type: 'status', items: statusRows });
        // `params` are declared here and sent back as-is.
        components.push({
          type: 'button',
          label: { en: 'Refresh now', fr: 'Actualiser', de: 'Aktualisieren', es: 'Actualizar' },
          icon: 'refresh-cw',
          style: 'secondary',
          action: { key: ACTIONS.REFRESH },
        });
        return { ttl_seconds: 300, components };
      },

      async action(gladys, { actionKey, config }) {
        logger.info(`onWidgetAction <- ${BOILER_STATUS_WIDGET}.${actionKey}`);
        if (actionKey === ACTIONS.REFRESH) {
          await service.refresh(config, { force: true });
          return {
            en: 'Data refreshed.',
            fr: 'Données actualisées.',
            de: 'Daten aktualisiert.',
            es: 'Datos actualizados.',
          };
        }
        throw new Error(`Unknown widget action: ${actionKey}`);
      },
    },
  };
}

/**
 * Freshness nudge: ask the core to re-pull every widget now instead of waiting
 * for the content TTL (rate-limited core-side, dropped while disconnected).
 */
export function refreshWidgets(gladys, widgets) {
  for (const key of Object.keys(widgets)) {
    gladys.requestWidgetRefresh(key);
  }
}
