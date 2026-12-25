import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, expect, test } from 'vitest';
import { parseDomain } from './domain.ts';

// Stands in for Wrangler: writes down each call and answers as Cloudflare would.
const WRANGLER = `
const { appendFileSync } = require('node:fs');
const call = process.argv.slice(2).join(' ');
appendFileSync(process.env.CALLS, call + '\\n');
if (process.env.FAIL && call.startsWith(process.env.FAIL)) process.exit(1);
if (call.startsWith('deploy')) {
  const deployed = { type: 'deploy', targets: ['https://peekaboo.acme.workers.dev'] };
  appendFileSync(process.env.WRANGLER_OUTPUT_FILE_PATH, JSON.stringify(deployed) + '\\n');
}
if (call.startsWith('secret list')) console.log(process.env.SECRETS);
`;

const dir = mkdtempSync(join(tmpdir(), 'peekaboo-test-'));
const calls = join(dir, 'calls.txt');

beforeAll(() => {
  mkdirSync(join(dir, 'app/apps/api'), { recursive: true });
  mkdirSync(join(dir, 'node_modules/wrangler/bin'), { recursive: true });
  writeFileSync(join(dir, 'package.json'), '{ "type": "module" }');
  writeFileSync(join(dir, 'node_modules/wrangler/package.json'), '{ "name": "wrangler" }');
  writeFileSync(join(dir, 'node_modules/wrangler/bin/wrangler.js'), WRANGLER);
  for (const file of ['install.ts', 'domain.ts']) {
    copyFileSync(new URL(file, import.meta.url), join(dir, file));
  }
});
afterAll(() => rmSync(dir, { recursive: true }));

function install(env: Record<string, string>) {
  writeFileSync(calls, '');
  const { status, stdout, stderr } = spawnSync(process.execPath, ['install.ts', 'install'], {
    cwd: dir,
    env: { ...process.env, CALLS: calls, SECRETS: '[]', ...env },
    encoding: 'utf8',
  });
  return { status, output: stdout + stderr, calls: readFileSync(calls, 'utf8').trim().split('\n') };
}

const DEPLOY = 'deploy main.js --no-bundle';
const MIGRATE = 'd1 migrations apply DB --remote --force';
const LIST = 'secret list --format json';

test('a first install deploys, creates the tables and asks for a password', () => {
  const run = install({});
  expect(run.calls).toEqual([DEPLOY, MIGRATE, LIST, 'secret put DASH_PASSWORD']);
  expect(run.output).toContain('add your first site: https://peekaboo.acme.workers.dev');
  expect(run.status).toBe(0);
});

test('an update keeps the password', () => {
  const run = install({ SECRETS: '[{ "name": "DASH_PASSWORD" }]' });
  expect(run.calls).toEqual([DEPLOY, MIGRATE, LIST]);
  expect(run.status).toBe(0);
});

test('a failed step stops the installation and says so', () => {
  const run = install({ FAIL: 'd1 migrations' });
  expect(run.calls).toEqual([DEPLOY, MIGRATE]);
  expect(run.output).toContain('Peekaboo was not fully installed');
  expect(run.output).not.toContain('Peekaboo is ready');
  expect(run.status).toBe(1);
});

test('reads a domain however it is typed', () => {
  expect(parseDomain(' https://Peek.Example.com/ ')).toBe('peek.example.com');
  expect(parseDomain('')).toBe('');
  expect(parseDomain('not a domain')).toBeUndefined();
  expect(parseDomain('localhost')).toBeUndefined();
});
