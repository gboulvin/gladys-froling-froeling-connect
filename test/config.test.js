import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig, DEFAULT_CONFIG, hasCredentials } from '../src/config.js';

test('normalizeConfig returns the defaults without credentials when called with no argument', () => {
  const config = normalizeConfig();
  assert.equal(config.poll_frequency, DEFAULT_CONFIG.poll_frequency);
  assert.equal(hasCredentials(config), false);
});

test('normalizeConfig trims the username and keeps the password as typed', () => {
  const config = normalizeConfig({ username: '  me@example.com ', password: ' pw ' });
  assert.equal(config.username, 'me@example.com');
  assert.equal(config.password, ' pw ');
  assert.equal(hasCredentials(config), true);
});

test('normalizeConfig coerces strings and never polls faster than a minute', () => {
  assert.equal(normalizeConfig({ poll_frequency: '600' }).poll_frequency, 600);
  assert.equal(normalizeConfig({ poll_frequency: 5 }).poll_frequency, 60);
  assert.equal(normalizeConfig({ poll_frequency: 'abc' }).poll_frequency, 300);
});
