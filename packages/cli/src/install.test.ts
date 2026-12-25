import { spawn } from 'node:child_process';
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, expect, test } from 'vitest';
import { parseDomain } from './domain.ts';

// Stands in for Wrangler: writes down each call and answers as Cloudflare would.
const WRANGLER = `
const { appendFileSync, readFileSync } = require('node:fs');
const call = process.argv.slice(2).join(' ');
const { ACCOUNTS, CALLS, CLOUDFLARE_ACCOUNT_ID, FAIL, SECRETS } = process.env;
const calls = readFileSync(CALLS, 'utf8');
appendFileSync(CALLS, call + (CLOUDFLARE_ACCOUNT_ID ? ' on ' + CLOUDFLARE_ACCOUNT_ID : '') + '\\n');
if (FAIL && call.startsWith(FAIL)) {
  console.error('Cloudflare says no');
  process.exit(1);
}
if (call.startsWith('whoami')) {
  if (!ACCOUNTS && !calls.includes('login')) process.exit(1);
  console.log(JSON.stringify({ accounts: JSON.parse(ACCOUNTS || '[{ "id": "a1", "name": "Acme" }]') }));
}
if (call.startsWith('deploy')) {
  const deployed = { type: 'deploy', targets: ['https://peekaboo.acme.workers.dev'] };
  appendFileSync(process.env.WRANGLER_OUTPUT_FILE_PATH, JSON.stringify(deployed) + '\\n');
}
if (call.startsWith('secret list')) {
  if (!SECRETS) {
    console.error('Worker "peekaboo" not found.');
    process.exit(1);
  }
  console.log(SECRETS);
}
if (call.startsWith('secret put')) appendFileSync(CALLS, 'password: ' + readFileSync(0, 'utf8') + '\\n');
`;

// The prompts only open in a terminal. This makes a pipe pass for one.
const TERMINAL = 'process.stdin.isTTY = process.stdout.isTTY = true;';

const dir = mkdtempSync(join(tmpdir(), 'peekaboo-test-'));
const calls = join(dir, 'calls.txt');

beforeAll(() => {
  mkdirSync(join(dir, 'app/apps/api'), { recursive: true });
  mkdirSync(join(dir, 'node_modules/wrangler/bin'), { recursive: true });
  writeFileSync(join(dir, 'package.json'), '{ "type": "module" }');
  writeFileSync(join(dir, 'terminal.js'), TERMINAL);
  writeFileSync(join(dir, 'node_modules/wrangler/package.json'), '{ "name": "wrangler" }');
  writeFileSync(join(dir, 'node_modules/wrangler/bin/wrangler.js'), WRANGLER);
  symlinkSync(
    fileURLToPath(new URL('../node_modules/@onekind', import.meta.url)),
    join(dir, 'node_modules/@onekind'),
  );
  for (const file of ['install.ts', 'domain.ts']) {
    copyFileSync(new URL(file, import.meta.url), join(dir, file));
  }
});
afterAll(() => rmSync(dir, { recursive: true }));

/** Runs the installer and types each answer once its question has appeared. */
async function install(
  env: Record<string, string>,
  answers: Array<[question: string, answer: string]> = [],
) {
  writeFileSync(calls, '');
  const flags = answers.length ? ['--import', './terminal.js'] : [];
  const { CLOUDFLARE_ACCOUNT_ID: _, CLOUDFLARE_API_TOKEN: __, ...inherited } = process.env;
  const child = spawn(process.execPath, [...flags, 'install.ts', 'install'], {
    cwd: dir,
    env: { ...inherited, ACCESSIBLE: '1', CALLS: calls, ACCOUNTS: ONE_ACCOUNT, ...env },
  });
  const waiting = [...answers];
  let output = '';
  let unread = '';
  const read = (chunk: string) => {
    output += chunk;
    unread += chunk;
    if (!waiting[0] || !unread.includes(waiting[0][0])) return;
    unread = '';
    child.stdin.write(`${waiting.shift()![1]}\n`);
  };
  for (const stream of [child.stdout, child.stderr]) stream.setEncoding('utf8').on('data', read);
  const status = await new Promise<number | null>((done) => child.on('close', done));
  return { status, output, calls: readFileSync(calls, 'utf8').trim().split('\n') };
}

const ONE_ACCOUNT = '[{ "id": "a1", "name": "Acme" }]';
const TWO_ACCOUNTS = '[{ "id": "a1", "name": "Acme" }, { "id": "b2", "name": "Bee" }]';
const INSTALLED = '[{ "name": "DASH_PASSWORD" }]';
const SECRET = 'a-long-test-password';

const WHO = 'whoami --json';
const LIST = 'secret list --format json';
const DEPLOY = 'deploy main.js --no-bundle';
const MIGRATE = 'd1 migrations apply DB --remote --force';
const PUT = ['secret put DASH_PASSWORD', `password: ${SECRET}`];

const NO_DOMAIN: [string, string] = ['domain [', ''];
const ANSWERS: Array<[string, string]> = [NO_DOMAIN, ['password: ', SECRET], ['enter to run', '']];

test('a first install asks for an address and a password, then deploys', async () => {
  const run = await install({}, ANSWERS);
  expect(run.calls).toEqual([WHO, LIST, DEPLOY, MIGRATE, ...PUT]);
  expect(run.output).toContain('add your first site: https://peekaboo.acme.workers.dev');
  expect(run.output).not.toContain(SECRET);
  expect(run.status).toBe(0);
});

test('a domain is checked, and added after the installation', async () => {
  const run = await install({}, [
    ['domain [', 'not a domain'],
    ['that is not a domain', 'Peek.Example.com'],
    ['password: ', 'too short'],
    ['use at least 12', SECRET],
    ['enter to run', ''],
  ]);
  expect(run.calls).toEqual([
    WHO,
    LIST,
    DEPLOY,
    MIGRATE,
    ...PUT,
    `${DEPLOY} --domain peek.example.com`,
  ]);
  expect(run.output).toContain('add your first site: https://peek.example.com');
});

test('a domain that cannot be added leaves the free address', async () => {
  const run = await install({ FAIL: `${DEPLOY} --domain` }, [
    ['domain [', 'peek.example.com'],
    ...ANSWERS.slice(1),
  ]);
  expect(run.output).toContain('peek.example.com was not added');
  expect(run.output).toContain('add your first site: https://peekaboo.acme.workers.dev');
  expect(run.status).toBe(0);
});

test('signs in when needed', async () => {
  const run = await install({ ACCOUNTS: '', SECRETS: INSTALLED });
  expect(run.calls).toEqual([WHO, 'login', WHO, LIST, DEPLOY, MIGRATE]);
});

test('asks which account to use when there are several', async () => {
  const run = await install({ ACCOUNTS: TWO_ACCOUNTS, SECRETS: INSTALLED }, [['Bee', '2']]);
  expect(run.calls).toEqual([WHO, ...[LIST, DEPLOY, MIGRATE].map((call) => `${call} on b2`)]);
});

test('an update asks nothing and keeps the password', async () => {
  const run = await install({ SECRETS: INSTALLED });
  expect(run.calls).toEqual([WHO, LIST, DEPLOY, MIGRATE]);
  expect(run.output).toContain('Updated Peekaboo');
  expect(run.status).toBe(0);
});

test('a failed step stops the installation and says why', async () => {
  const run = await install({ SECRETS: INSTALLED, FAIL: 'd1 migrations' });
  expect(run.calls).toEqual([WHO, LIST, DEPLOY, MIGRATE]);
  expect(run.output).toContain('Cloudflare says no');
  expect(run.output).toContain('Peekaboo was not fully installed');
  expect(run.status).toBe(1);
});

test('does not take a problem with Cloudflare for a first install', async () => {
  const run = await install({ FAIL: 'secret list' });
  expect(run.calls).toEqual([WHO, LIST]);
  expect(run.status).toBe(1);
});

test('reads a domain however it is typed', () => {
  expect(parseDomain(' https://Peek.Example.com/ ')).toBe('peek.example.com');
  expect(parseDomain('')).toBe('');
  expect(parseDomain('not a domain')).toBeUndefined();
  expect(parseDomain('localhost')).toBeUndefined();
});
