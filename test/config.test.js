import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig, DEFAULT_CONFIG } from '../src/config.js';

test('normalizeConfig returns the defaults when called with no argument', () => {
  assert.deepEqual(normalizeConfig(), DEFAULT_CONFIG);
});

test('normalizeConfig coerces a string threshold and keeps it in 0-100', () => {
  assert.equal(normalizeConfig({ low_threshold: '20' }).low_threshold, 20);
  assert.equal(normalizeConfig({ low_threshold: 500 }).low_threshold, 100);
  assert.equal(normalizeConfig({ low_threshold: -3 }).low_threshold, 0);
});

test('normalizeConfig falls back to the default for garbage', () => {
  assert.equal(normalizeConfig({ low_threshold: 'abc' }).low_threshold, 10);
});
