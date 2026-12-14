import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { KegRegistry } from '../src/devices/index.js';
import { normalizeConfig } from '../src/config.js';

export const config = normalizeConfig();

export const reading = (over = {}) => ({
  mac: 'AA:BB:CC:DD:EE:01',
  port: 1,
  name: 'IPA',
  size_ml: 19000,
  start_ml: 19000,
  dispensed_ml: 1000,
  ...over,
});

export async function setup() {
  const dir = await mkdtemp(path.join(tmpdir(), 'kegtron-'));
  return {
    gladys: createFakeGladys(),
    registry: new KegRegistry(path.join(dir, 'kegs.json')),
    file: path.join(dir, 'kegs.json'),
  };
}
