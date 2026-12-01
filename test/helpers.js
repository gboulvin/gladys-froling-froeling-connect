// Fake Fröling cloud used by the tests: no network.

export const FACILITIES = [
  { facilityId: 4711, name: 'Cellar boiler', status: 'OK', equipmentNumber: 99 },
];

export const COMPONENTS = {
  4711: [
    { componentId: '1_100', displayName: 'Boiler' },
    { componentId: '2_200', displayName: 'Hot water' },
  ],
};

export const DETAILS = {
  '1_100': {
    componentId: '1_100',
    displayName: 'Boiler',
    parameters: [
      { id: '1', displayName: 'Boiler temperature', unit: '°C', value: '72,5' },
      { id: '2', displayName: 'Operating hours', unit: 'h', value: '1234' },
      { id: '3', displayName: 'State', value: '2', stringListKeyValues: { 2: 'Heating' } },
      { id: '4', displayName: 'Mystery', unit: 'zz', value: '5' },
      { id: '5', displayName: 'Broken', unit: '°C', value: 'n/a' },
    ],
  },
  '2_200': {
    componentId: '2_200',
    displayName: 'Hot water',
    parameters: [{ id: '1', displayName: 'Tank temperature', unit: '°C', value: 55 }],
  },
};

/** A fake cloud client whose data can be changed between two refreshes. */
export function createFakeCloud() {
  const cloud = {
    facilities: structuredClone(FACILITIES),
    notifications: [],
    calls: 0,
    fail: null,
    createClient() {
      return {
        async listFacilities() {
          cloud.calls += 1;
          if (cloud.fail) throw cloud.fail;
          return cloud.facilities;
        },
        async listComponents(id) {
          return COMPONENTS[id] ?? [];
        },
        async getComponent(_facility, componentId) {
          return DETAILS[componentId];
        },
        async listNotifications() {
          return cloud.notifications;
        },
      };
    },
  };
  return cloud;
}
