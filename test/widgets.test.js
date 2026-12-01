import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { normalizeConfig } from '../src/config.js';
import { createService } from '../src/service.js';
import { BOILER_STATUS_WIDGET, createWidgets, refreshWidgets } from '../src/widgets.js';
import { FroelingError } from '../src/froeling.js';
import { createFakeCloud } from './helpers.js';

const config = normalizeConfig({ username: 'me@example.com', password: 'pw' });

function setup() {
  const gladys = createFakeGladys();
  const cloud = createFakeCloud();
  const service = createService(gladys, { createClient: cloud.createClient });
  const widgets = createWidgets(service);
  const get = () =>
    widgets[BOILER_STATUS_WIDGET].get(gladys, {
      settings: {},
      language: 'en',
      units: 'metric',
      config,
    });
  return { gladys, cloud, service, widgets, get };
}

test('the boiler_status content is valid and rendered exactly as sent', async () => {
  const { get } = setup();
  assert.deepEqual(validateWidgetContent(await get()), []);
});

test('the live tiles reference features the integration publishes', async () => {
  const { service, get } = setup();
  const content = await get();
  const featureIds = new Set(
    service.getDevices().flatMap((device) => device.features.map((f) => f.external_id)),
  );
  const tiles = content.components.filter((c) => c.device_feature);
  assert.equal(tiles.length, 2, 'the two temperature sensors');
  for (const tile of tiles) {
    assert.ok(featureIds.has(tile.device_feature), `unknown feature ${tile.device_feature}`);
  }
});

test('unread notifications turn the row to a warning', async () => {
  const { cloud, get } = setup();
  cloud.notifications = [{ id: 1, unread: true }];
  const content = await get();
  const rows = content.components.filter((c) => c.type === 'status').flatMap((c) => c.items);
  assert.ok(rows.some((row) => row.color === 'warning' && row.value === 1));
});

test('an unreachable cloud shows a valid explanation instead of failing', async () => {
  const { cloud, get } = setup();
  cloud.fail = new FroelingError('down', 'network');
  const content = await get();
  assert.deepEqual(validateWidgetContent(content), []);
  assert.equal(content.components[0].type, 'text');
});

test('the refresh button is handled and an unknown action is refused', async () => {
  const { gladys, cloud, widgets, get } = setup();
  const content = await get();
  const { action } = content.components.find((c) => c.type === 'button');
  const toast = await widgets[BOILER_STATUS_WIDGET].action(gladys, {
    actionKey: action.key,
    params: {},
    settings: {},
    config,
  });
  assert.ok(toast.en.length <= 200);
  assert.equal(cloud.calls, 2, 'the tap forced a new read');
  await assert.rejects(
    widgets[BOILER_STATUS_WIDGET].action(gladys, { actionKey: 'nope', params: {}, config }),
  );
});

test('refreshWidgets nudges every widget', () => {
  const { gladys, widgets } = setup();
  refreshWidgets(gladys, widgets);
  assert.deepEqual(gladys.fake.widgetRefreshes, [BOILER_STATUS_WIDGET]);
});
