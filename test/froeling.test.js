import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFroelingClient, FroelingError } from '../src/froeling.js';

const jwt = (payload) => `Bearer h.${Buffer.from(JSON.stringify(payload)).toString('base64url')}.s`;

function fakeFetch(handlers) {
  const calls = [];
  const fetchImpl = async (url, init = {}) => {
    calls.push({ url, init });
    const handler = handlers.shift();
    return handler(url, init);
  };
  return { fetchImpl, calls };
}

const json = (body, status = 200, headers = {}) =>
  new Response(JSON.stringify(body), { status, headers });

const credentials = { username: 'me@example.com', password: 'secret' };

test('logs in, then sends the token and the user id of the JWT', async () => {
  const { fetchImpl, calls } = fakeFetch([
    () => json({}, 200, { authorization: jwt({ userId: 42 }) }),
    () => json([{ facilityId: 1 }, { nope: true }]),
  ]);
  const client = createFroelingClient(credentials, { fetch: fetchImpl });
  const facilities = await client.listFacilities();
  assert.deepEqual(facilities, [{ facilityId: 1 }]);
  assert.match(calls[0].url, /\/resources\/login$/);
  assert.deepEqual(JSON.parse(calls[0].init.body), { osType: 'web', ...credentials });
  assert.match(calls[1].url, /\/user\/42\/facility$/);
  assert.equal(calls[1].init.headers.Authorization, jwt({ userId: 42 }));
});

test('a 401 triggers one new login, a second 401 fails', async () => {
  const login = () => json({}, 200, { authorization: jwt({ userId: 1 }) });
  const ok = fakeFetch([login, () => json({}, 401), login, () => json([])]);
  const client = createFroelingClient(credentials, { fetch: ok.fetchImpl });
  assert.deepEqual(await client.listNotifications(), []);

  const ko = fakeFetch([login, () => json({}, 401), login, () => json({}, 401)]);
  const client2 = createFroelingClient(credentials, { fetch: ko.fetchImpl });
  await assert.rejects(client2.listNotifications(), (err) => err.kind === 'auth');
});

test('wrong credentials, missing credentials and network errors are told apart', async () => {
  const refused = createFroelingClient(credentials, {
    fetch: async () => json({}, 401),
  });
  await assert.rejects(refused.authenticate(), (err) => err.kind === 'auth');

  const empty = createFroelingClient({}, { fetch: async () => assert.fail('no request') });
  await assert.rejects(empty.authenticate(), (err) => err.kind === 'config');

  const down = createFroelingClient(credentials, {
    fetch: async () => {
      throw new TypeError('fetch failed');
    },
  });
  await assert.rejects(
    down.authenticate(),
    (err) => err instanceof FroelingError && err.kind === 'network',
  );
});

test('a token without a user id is refused', async () => {
  const client = createFroelingClient(credentials, {
    fetch: async () => json({}, 200, { authorization: 'Bearer nonsense' }),
  });
  await assert.rejects(client.authenticate(), (err) => err.kind === 'auth');
});

test('getComponent merges the views of the component by parameter id', async () => {
  const { fetchImpl, calls } = fakeFetch([
    () => json({}, 200, { authorization: jwt({ userId: 7 }) }),
    () =>
      json({
        displayName: 'Boiler',
        topView: { infoParams: [{ id: 'a', value: 1 }], configParams: [{ id: 'b', value: 2 }] },
        stateView: [{ id: 'a', value: 3 }],
        setupView: [{ id: 'c', value: 4 }],
      }),
  ]);
  const client = createFroelingClient(credentials, { fetch: fetchImpl });
  const component = await client.getComponent(5, '1_100');
  assert.match(calls[1].url, /\/user\/7\/facility\/5\/component\/1_100$/);
  assert.deepEqual(
    component.parameters.map((p) => [p.id, p.value]),
    [
      ['a', 3],
      ['b', 2],
      ['c', 4],
    ],
  );
});
