// -----------------------------------------------------------------------------
// Device type: BOILER (a Fröling facility).
//
// One Gladys device per facility of the account. Its features are built from
// the parameters the Fröling cloud exposes on the components of the facility
// (boiler, buffer tank, heating circuit...): the portal decides which exist,
// so they are discovered, not hardcoded. A parameter becomes a feature when
// its unit is one we know how to map to a Gladys category; the facility status
// and the parameters that are an enumeration (operating state...) become text
// features.
//
// External ids: the device is keyed on the facility id, a feature on
// `<componentId>-<parameterId>`, both given by the cloud and stable. Never
// derive them from a (translatable, renamable) display name.
// -----------------------------------------------------------------------------

import {
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';

export const DEVICE_TYPE = 'boiler';
export const STATUS_FEATURE = 'status';

// Unit sent by the cloud -> how it is published. Anything else is ignored: a
// feature needs a category and a unit Gladys knows, and guessing one would
// show a wrong graph.
const UNIT_MAPPING = {
  '°C': {
    category: DEVICE_FEATURE_CATEGORIES.TEMPERATURE_SENSOR,
    type: DEVICE_FEATURE_TYPES.SENSOR.DECIMAL,
    unit: DEVICE_FEATURE_UNITS.CELSIUS,
    min: -100,
    max: 1500,
  },
  '%': {
    category: DEVICE_FEATURE_CATEGORIES.LEVEL_SENSOR,
    type: DEVICE_FEATURE_TYPES.SENSOR.DECIMAL,
    unit: DEVICE_FEATURE_UNITS.PERCENT,
    min: 0,
    max: 100,
  },
  h: {
    category: DEVICE_FEATURE_CATEGORIES.DURATION,
    type: DEVICE_FEATURE_TYPES.DURATION.DECIMAL,
    unit: DEVICE_FEATURE_UNITS.HOURS,
    min: 0,
    max: 10_000_000,
  },
  min: {
    category: DEVICE_FEATURE_CATEGORIES.DURATION,
    type: DEVICE_FEATURE_TYPES.DURATION.DECIMAL,
    unit: DEVICE_FEATURE_UNITS.MINUTES,
    min: 0,
    max: 10_000_000,
  },
  kW: {
    category: DEVICE_FEATURE_CATEGORIES.ENERGY_SENSOR,
    type: DEVICE_FEATURE_TYPES.ENERGY_SENSOR.POWER,
    unit: DEVICE_FEATURE_UNITS.KILOWATT,
    min: 0,
    max: 100_000,
  },
  kWh: {
    category: DEVICE_FEATURE_CATEGORIES.ENERGY_SENSOR,
    type: DEVICE_FEATURE_TYPES.ENERGY_SENSOR.INDEX,
    unit: DEVICE_FEATURE_UNITS.KILOWATT_HOUR,
    min: 0,
    max: 1_000_000_000,
  },
  bar: {
    category: DEVICE_FEATURE_CATEGORIES.PRESSURE_SENSOR,
    type: DEVICE_FEATURE_TYPES.SENSOR.DECIMAL,
    unit: DEVICE_FEATURE_UNITS.BAR,
    min: 0,
    max: 1000,
  },
};

const MAX_NAME_LENGTH = 120;

const clip = (text) => String(text).slice(0, MAX_NAME_LENGTH);

// Feature keys end up in an external id: keep them to a safe alphabet.
const slug = (text) =>
  String(text)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

export function deviceExternalId(gladys, facilityId) {
  return gladys.externalIds(DEVICE_TYPE, String(facilityId)).device;
}

export function facilityName(facility) {
  return clip(facility.name || `Fröling ${facility.equipmentNumber ?? facility.facilityId}`);
}

const toNumber = (value) => {
  if (value === null || value === undefined || value === '') {
    return null;
  }
  const number = Number(String(value).replace(',', '.'));
  return Number.isFinite(number) ? number : null;
};

/**
 * Turn a cloud parameter into a feature and its current value, or null when
 * it has no usable mapping.
 */
export function featureFromParameter(gladys, facility, component, param) {
  const ids = gladys.externalIds(DEVICE_TYPE, String(facility.facilityId));
  const key = slug(`${component.componentId}-${param.id}`);
  if (!key) {
    return null;
  }
  const name = clip(`${component.displayName} - ${param.displayName ?? param.name ?? param.id}`);

  // Enumerations (operating state...): the value is a code, the label a text.
  if (param.stringListKeyValues && typeof param.stringListKeyValues === 'object') {
    const label = param.stringListKeyValues[String(param.value)];
    if (label === undefined) {
      return null;
    }
    return {
      feature: {
        name,
        external_id: ids.feature(key),
        category: DEVICE_FEATURE_CATEGORIES.TEXT,
        type: DEVICE_FEATURE_TYPES.TEXT.TEXT,
        min: 0,
        max: 0,
        read_only: true,
        has_feedback: false,
        keep_history: false,
      },
      value: String(label),
    };
  }

  const mapping = UNIT_MAPPING[String(param.unit ?? '').trim()];
  const value = toNumber(param.value);
  if (!mapping || value === null) {
    return null;
  }
  return {
    feature: {
      name,
      external_id: ids.feature(key),
      category: mapping.category,
      type: mapping.type,
      unit: mapping.unit,
      min: mapping.min,
      max: mapping.max,
      read_only: true,
      has_feedback: false,
      keep_history: true,
    },
    value,
  };
}

/**
 * Build the discovery payload of a facility and the states to publish.
 * @param {object} facility the cloud facility
 * @param {Array<{componentId: string, displayName: string, parameters: object[]}>} components
 * @returns {{ device: object, values: Map<string, number | string> }}
 */
export function buildBoiler(gladys, facility, components) {
  const ids = gladys.externalIds(DEVICE_TYPE, String(facility.facilityId));
  const features = [];
  const values = new Map();

  if (facility.status) {
    features.push({
      name: 'Status',
      external_id: ids.feature(STATUS_FEATURE),
      category: DEVICE_FEATURE_CATEGORIES.TEXT,
      type: DEVICE_FEATURE_TYPES.TEXT.TEXT,
      min: 0,
      max: 0,
      read_only: true,
      has_feedback: false,
      keep_history: false,
    });
    values.set(ids.feature(STATUS_FEATURE), String(facility.status));
  }

  for (const component of components) {
    for (const param of component.parameters) {
      const built = featureFromParameter(gladys, facility, component, param);
      // Two parameters can slug to the same key: the first one wins.
      if (built && !values.has(built.feature.external_id)) {
        features.push(built.feature);
        values.set(built.feature.external_id, built.value);
      }
    }
  }

  return {
    device: {
      name: facilityName(facility),
      external_id: ids.device,
      // Gladys reads the device once a minute at most; the service skips the
      // polls in between to honour the interval the user chose.
      poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
      features,
    },
    values,
  };
}
