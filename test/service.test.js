import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { normalizeConfig } from '../src/config.js';
import {
  BOILER_NOTIFICATION_TRIGGER,
  BOILER_STATUS_CHANGED_TRIGGER,
  createService,
} from '../src/service.js';
import { FroelingError } from '../src/froeling.js';
import { createFakeCloud } from './helpers.js';

const config = normalizeConfig({ username: 'me@example.com', password: 'pw' });

function setup() {
  const gladys = createFakeGladys();
  const cloud = createFakeCloud();
  const service = createService(gladys, { createClient: cloud.createClient });
  return { gladys, cloud, service };
}

test('a refresh builds the devices and publishes their states', async () => {
  const { gladys, service } = setup();
  const snapshot = await service.refresh(config);
  assert.equal(snapshot.boilers.length, 1);
  assert.equal(service.getDevices().length, 1);
  assert.equal(gladys.fake.states.length, 5);
  const text = gladys.fake.states.find((s) => s.text === 'Heating');
  assert.ok(text, 'the enumeration is published as text');
  assert.ok(gladys.fake.states.some((s) => s.state === 72.5));
  await gladys.publishDiscoveredDevices(service.getDevices());
});

test('refreshes are shared until poll_frequency elapses, force bypasses it', async (t) => {
  t.mock.timers.enable({ apis: ['Date'] });
  const { cloud, service } = setup();
  await service.refresh(config);
  await service.refresh(config);
  assert.equal(cloud.calls, 1, 'second call served from the snapshot');
  t.mock.timers.tick(200_000);
  await service.refresh(config);
  assert.equal(cloud.calls, 1);
  t.mock.timers.tick(100_000);
  await service.refresh(config);
  assert.equal(cloud.calls, 2, 'due after the interval');
  await service.refresh(config, { force: true });
  assert.equal(cloud.calls, 3);
});

test('concurrent refreshes share one cloud read', async () => {
  const { cloud, service } = setup();
  await Promise.all([service.refresh(config), service.refresh(config), service.refresh(config)]);
  assert.equal(cloud.calls, 1);
});

test('the first snapshot only seeds the events, then changes fire them', async () => {
  const { gladys, cloud, service } = setup();
  cloud.notifications = [{ id: 1, subject: 'old', notificationType: 'INFO', facilityId: 4711 }];
  await service.refresh(config);
  assert.equal(gladys.fake.sceneEvents.length, 0, 'nothing replayed at start');

  cloud.facilities[0].status = 'ERROR';
  cloud.notifications.push({
    id: 2,
    subject: 'Ash box full',
    notificationType: 'warning',
    facilityId: 4711,
  });
  await service.refresh(config, { force: true });
  const events = gladys.fake.sceneEvents;
  assert.deepEqual(
    events.map((e) => e.key),
    [BOILER_STATUS_CHANGED_TRIGGER, BOILER_NOTIFICATION_TRIGGER],
  );
  assert.equal(events[0].data.status, 'ERROR');
  assert.equal(events[0].data.previous_status, 'OK');
  assert.equal(events[0].data.device, gladys.externalIds('boiler', '4711').device);
  assert.equal(events[1].data.type, 'WARNING');
  assert.equal(events[1].data.subject, 'Ash box full');

  await service.refresh(config, { force: true });
  assert.equal(gladys.fake.sceneEvents.length, 2, 'the same data fires nothing again');
});

test('a failing notification endpoint does not break the refresh', async () => {
  const { cloud, service } = setup();
  const original = cloud.createClient;
  const createClient = (credentials) => ({
    ...original(credentials),
    listNotifications: async () => {
      throw new Error('boom');
    },
  });
  const failing = createService(createFakeGladys(), { createClient });
  assert.equal((await failing.refresh(config)).notifications.length, 0);
  assert.ok(service);
});

test('missing credentials and cloud errors are reported and thrown', async () => {
  const { gladys, cloud, service } = setup();
  await assert.rejects(service.refresh(normalizeConfig()), (err) => err.kind === 'config');
  cloud.fail = new FroelingError('nope', 'auth');
  await assert.rejects(service.refresh(config, { force: true }), (err) => err.kind === 'auth');
  assert.equal(service.getSnapshot(), null);
  assert.ok(gladys);
});
