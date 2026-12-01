// -----------------------------------------------------------------------------
// Client of the Fröling Connect cloud API (connect-api.froeling.com).
//
// The API is not officially documented: the endpoints below are those used by
// the Fröling Connect web portal and by the open source `froeling-connect`
// Python library the Home Assistant integration is built on. Everything is
// read-only here.
//
// Authentication: POST the credentials, the JWT comes back in the
// `Authorization` header and carries the `userId` used in every other URL. The
// token only lives in memory (never logged, never written to disk); an expired
// one is replaced by a new login on the first 401.
// -----------------------------------------------------------------------------

const BASE_URL = 'https://connect-api.froeling.com';
const REQUEST_TIMEOUT_MS = 20_000;

export class FroelingError extends Error {
  /**
   * @param {string} message
   * @param {'auth' | 'network' | 'config'} kind
   */
  constructor(message, kind) {
    super(message);
    this.name = 'FroelingError';
    this.kind = kind;
  }
}

function userIdFromToken(token) {
  try {
    const payload = token.replace(/^Bearer\s+/i, '').split('.')[1];
    const { userId } = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (userId !== undefined && userId !== null) {
      return userId;
    }
  } catch {
    // Falls through to the error below.
  }
  throw new FroelingError('The Fröling token has an unexpected format', 'auth');
}

/**
 * @param {{ username?: string, password?: string }} credentials
 * @param {{ fetch?: typeof fetch }} [options] `fetch` is injectable for the tests
 */
export function createFroelingClient(credentials, { fetch: fetchImpl = fetch } = {}) {
  let token = null;
  let userId = null;

  async function send(url, init) {
    try {
      return await fetchImpl(url, { ...init, signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
    } catch (err) {
      throw new FroelingError(`Fröling cloud unreachable: ${err.message}`, 'network');
    }
  }

  async function login() {
    if (!credentials.username || !credentials.password) {
      throw new FroelingError('Fröling username and password are not configured', 'config');
    }
    const res = await send(`${BASE_URL}/connect/v1.0/resources/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        osType: 'web',
        username: credentials.username,
        password: credentials.password,
      }),
    });
    if (res.status === 401 || res.status === 403) {
      throw new FroelingError('Fröling refused the username or password', 'auth');
    }
    if (!res.ok) {
      throw new FroelingError(`Fröling login failed (HTTP ${res.status})`, 'network');
    }
    const received = res.headers.get('authorization');
    if (!received) {
      throw new FroelingError('Fröling login returned no token', 'auth');
    }
    userId = userIdFromToken(received);
    token = received;
  }

  async function get(path, retried = false) {
    if (!token) {
      await login();
    }
    const url = `${BASE_URL}${path.replace('{userId}', encodeURIComponent(userId))}`;
    const res = await send(url, { headers: { Authorization: token, Accept: 'application/json' } });
    if (res.status === 401 && !retried) {
      token = null;
      return get(path, true);
    }
    if (res.status === 401) {
      throw new FroelingError('Fröling refused the session token', 'auth');
    }
    if (!res.ok) {
      throw new FroelingError(`Fröling request failed (HTTP ${res.status})`, 'network');
    }
    try {
      return await res.json();
    } catch {
      throw new FroelingError('Fröling answered with invalid JSON', 'network');
    }
  }

  const asList = (value) => (Array.isArray(value) ? value : []);

  return {
    /** Check the credentials: resolves the user id, throws a FroelingError. */
    async authenticate() {
      token = null;
      await login();
      return userId;
    },

    /** The boilers (facilities) of the account. */
    async listFacilities() {
      const list = asList(await get('/connect/v1.0/resources/service/user/{userId}/facility'));
      return list.filter((facility) => facility && facility.facilityId !== undefined);
    },

    /** The components (boiler, heating circuit, hot water tank...) of a facility. */
    async listComponents(facilityId) {
      const path = `/fcs/v1.0/resources/user/{userId}/facility/${encodeURIComponent(facilityId)}/componentList`;
      return asList(await get(path)).filter(
        (component) => typeof component?.componentId === 'string',
      );
    },

    /** The detail of a component, its parameters flattened like the portal shows them. */
    async getComponent(facilityId, componentId) {
      const path = `/fcs/v1.0/resources/user/{userId}/facility/${encodeURIComponent(
        facilityId,
      )}/component/${encodeURIComponent(componentId)}`;
      const raw = await get(path);
      const byId = new Map();
      const add = (params) => {
        for (const param of asList(params)) {
          if (param && param.id !== undefined) {
            byId.set(String(param.id), param);
          }
        }
      };
      add(raw?.topView?.infoParams);
      add(raw?.topView?.pictureParams);
      add(raw?.topView?.configParams);
      add(raw?.stateView);
      add(raw?.setupView);
      return {
        componentId,
        displayName: raw?.displayName ?? componentId,
        parameters: [...byId.values()],
      };
    },

    /** The notifications (alarms, warnings, infos) of every facility. */
    async listNotifications() {
      const list = asList(await get('/connect/v1.0/resources/service/user/{userId}/notification'));
      return list.filter((notification) => notification && notification.id !== undefined);
    },
  };
}
