import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { normalizeConfig } from '../src/config.js';
import { createService } from '../src/service.js';
import { createSceneActions } from '../src/scenes.js';
import { testConnection } from '../src/actions.js';
import { FroelingError } from '../src/froeling.js';
import { createFakeCloud } from './helpers.js';

const config = normalizeConfig({ username: 'me@example.com', password: 'pw' });

function setup() {
  const gladys = createFakeGladys();
  const cloud = createFakeCloud();
  const service = createService(gladys, { createClient: cloud.createClient });
  return { gladys, cloud, service };
}

test('refresh_data reads the cloud now and resolves the declared outputs', async () => {
  const { gladys, cloud, service } = setup();
  cloud.notifications = [
    { id: 1, unread: true },
    { id: 2, unread: false },
  ];
  const outputs = await createSceneActions(service).refresh_data(gladys, { fields: {}, config });
  assert.deepEqual(outputs, { devices: 1, unread_notifications: 1 });
  await createSceneActions(service).refresh_data(gladys, { fields: {}, config });
  assert.equal(cloud.calls, 2, 'forced, not served from the snapshot');
});

test('refresh_data fails the action when the cloud cannot be read', async () => {
  const { gladys, cloud, service } = setup();
  cloud.fail = new FroelingError('down', 'network');
  await assert.rejects(createSceneActions(service).refresh_data(gladys, { fields: {}, config }));
});

test('test_connection answers in every language', async () => {
  const { cloud, service } = setup();
  const ok = await testConnection(service, config);
  assert.match(ok.en, /1 boiler/);
  const missing = await testConnection(service, normalizeConfig());
  cloud.fail = new FroelingError('x', 'auth');
  const refused = await testConnection(service, config);
  for (const message of [ok, missing, refused]) {
    assert.deepEqual(Object.keys(message).sort(), ['de', 'en', 'es', 'fr']);
  }
  assert.notEqual(refused.en, missing.en);
});
