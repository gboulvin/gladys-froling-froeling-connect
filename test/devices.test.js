import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { buildBoiler } from '../src/devices/boiler.js';
import { isBoilerExternalId } from '../src/devices/index.js';
import { COMPONENTS, DETAILS, FACILITIES } from './helpers.js';

const gladys = createFakeGladys();
const components = COMPONENTS[4711].map((c) => DETAILS[c.componentId]);
const { device, values } = buildBoiler(gladys, FACILITIES[0], components);

test('the external ids come from the facility and component ids, never from a label', () => {
  assert.equal(device.external_id, gladys.externalIds('boiler', '4711').device);
  const ids = device.features.map((f) => f.external_id);
  assert.ok(ids.includes(gladys.externalIds('boiler', '4711').feature('1-100-1')));
  assert.ok(ids.includes(gladys.externalIds('boiler', '4711').feature('status')));
  assert.equal(new Set(ids).size, ids.length, 'ids are unique');
});

test('known units become sensors, enumerations become text, the rest is ignored', () => {
  const names = device.features.map((f) => f.name);
  assert.deepEqual(names, [
    'Status',
    'Boiler - Boiler temperature',
    'Boiler - Operating hours',
    'Boiler - State',
    'Hot water - Tank temperature',
  ]);
  const byName = Object.fromEntries(
    device.features.map((f) => [f.name, values.get(f.external_id)]),
  );
  assert.equal(byName['Boiler - Boiler temperature'], 72.5, 'decimal comma is accepted');
  assert.equal(byName['Boiler - State'], 'Heating');
  assert.equal(byName.Status, 'OK');
});

test('every feature carries the columns Gladys needs to create it', () => {
  for (const feature of device.features) {
    assert.equal(typeof feature.name, 'string');
    assert.equal(typeof feature.min, 'number');
    assert.equal(typeof feature.max, 'number');
    assert.ok(feature.min <= feature.max);
    assert.equal(feature.read_only, true);
    assert.equal(typeof feature.has_feedback, 'boolean');
  }
});

test('Gladys accepts the discovery payload', async () => {
  const fresh = createFakeGladys();
  await fresh.publishDiscoveredDevices([device]);
  assert.equal(fresh.fake.discoveredDevices.length, 1);
});

test('isBoilerExternalId recognises the boilers and their features only', () => {
  assert.ok(isBoilerExternalId(gladys, device.external_id));
  assert.ok(isBoilerExternalId(gladys, device.features[0].external_id));
  assert.ok(!isBoilerExternalId(gladys, gladys.externalIds('other', '1').device));
  assert.ok(!isBoilerExternalId(gladys, undefined));
});
