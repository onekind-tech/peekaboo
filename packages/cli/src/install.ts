#!/usr/bin/env node
import { createPrompts, password, select, text, Theme, type WorkContext } from '@onekind/prompts';
import { execFile, execFileSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { parseDomain } from './domain.ts';

type Account = { id: string; name: string };
type Run = { input?: string; signal?: AbortSignal };

const PASSWORD = 'DASH_PASSWORD';
const PASSWORD_LENGTH = 12;
const WRANGLER = join(
  dirname(createRequire(import.meta.url).resolve('wrangler/package.json')),
  'bin/wrangler.js',
);
const FREE_ADDRESS = 'a free workers.dev address';
const DEPLOY = ['deploy', 'main.js', '--no-bundle'];

const { ask, spinner } = createPrompts({ theme: Theme.Honey });

// Wrangler may write into its config, so it works on a copy.
const copy = mkdtempSync(join(tmpdir(), 'peekaboo-'));
process.on('exit', () => rmSync(copy, { recursive: true, force: true }));

const report = join(copy, 'deploy.ndjson');
process.env.WRANGLER_OUTPUT_FILE_PATH = report;
const cwd = join(copy, 'apps/api');

/** Runs Wrangler out of sight, where it answers its own questions with their defaults. */
async function wrangler(args: string[], { input = '', signal }: Run = {}): Promise<string> {
  const running = promisify(execFile)(process.execPath, [WRANGLER, ...args], { cwd, signal });
  running.child.stdin?.end(input);
  return (await running).stdout;
}

/** Runs Wrangler in the terminal, where it can ask. */
function wranglerInTerminal(args: string[]) {
  execFileSync(process.execPath, [WRANGLER, ...args], { cwd, stdio: 'inherit' });
}

const outputOf = (error: unknown) => {
  const { stdout = '', stderr = '' } = error as { stdout?: string; stderr?: string };
  return `${stdout}${stderr}`.trim();
};

function explain(error: unknown): never {
  const output = outputOf(error);
  if (!output) throw error;
  console.error(`\n${output}\n`);
  throw new Error('Wrangler stopped. It says why above.');
}

async function listAccounts(): Promise<Account[]> {
  return (JSON.parse(await wrangler(['whoami', '--json'])) as { accounts: Account[] }).accounts;
}

async function signIn() {
  // Such a token may not be allowed to list accounts, and there is nothing to sign in to.
  if (process.env.CLOUDFLARE_API_TOKEN) return;
  let accounts = await spinner(
    'Looking for your Cloudflare account',
    () => listAccounts().catch(() => undefined),
    { done: false },
  );
  if (!accounts) {
    wranglerInTerminal(['login']);
    accounts = await listAccounts().catch(explain);
  }
  if (accounts.length < 2 || process.env.CLOUDFLARE_ACCOUNT_ID || !process.stdin.isTTY) return;
  const { account } = await ask('Use the Cloudflare account {account}', {
    account: select(accounts.map(({ id, name }) => ({ value: id, label: name }))),
  });
  process.env.CLOUDFLARE_ACCOUNT_ID = account;
}

/** Only a finished installation has a password. */
async function isInstalled(): Promise<boolean> {
  try {
    const listed = await wrangler(['secret', 'list', '--format', 'json']);
    return (JSON.parse(listed) as Array<{ name: string }>).some(({ name }) => name === PASSWORD);
  } catch (error) {
    if (outputOf(error).includes('Worker "peekaboo" not found')) return false;
    return explain(error);
  }
}

async function deploy(
  { log, signal }: Pick<WorkContext, 'log' | 'signal'>,
  chosenPassword?: string,
) {
  try {
    log('Uploading the Worker');
    await wrangler(DEPLOY, { signal });
    log('Preparing the database');
    await wrangler(['d1', 'migrations', 'apply', 'DB', '--remote', '--force'], { signal });
    if (!chosenPassword) return;
    log('Saving the password');
    await wrangler(['secret', 'put', PASSWORD], { input: chosenPassword, signal });
  } catch (error) {
    explain(error);
  }
}

function deployedUrl(): string | undefined {
  const entries = readFileSync(report, 'utf8').trim().split('\n');
  return entries
    .map((line) => JSON.parse(line) as { type: string; targets?: string[] })
    .find(({ type }) => type === 'deploy')?.targets?.[0];
}

// In the terminal, because out of sight Wrangler would take over a domain that is already in use.
// Peekaboo already works without the domain, so a problem here does not fail the installation.
function addDomain(domain: string): boolean {
  console.log(
    `\nAdding ${domain}. If it is already in use, you are asked before anything changes.`,
  );
  try {
    wranglerInTerminal([...DEPLOY, '--domain', domain]);
    return true;
  } catch {
    console.error(
      `\n${domain} was not added. You can still add it to the peekaboo Worker in the Cloudflare dashboard.`,
    );
    return false;
  }
}

async function firstInstall() {
  const { answers } = await ask('Install Peekaboo at {domain} with the password {password}', {
    domain: text({
      placeholder: FREE_ADDRESS,
      hint: 'or type your own domain, such as peek.example.com',
      empty: FREE_ADDRESS,
      validate: (domain) =>
        parseDomain(domain) === undefined ? 'that is not a domain' : undefined,
    }),
    password: password({
      hint: `at least ${PASSWORD_LENGTH} characters, shared by everyone who signs in`,
      validate: (value) =>
        value.length < PASSWORD_LENGTH ? `use at least ${PASSWORD_LENGTH} characters` : undefined,
    }),
  }).run((given, context) => deploy(context, given.password), {
    doing: 'Installing',
    done: () => 'Installed Peekaboo',
  });

  const domain = parseDomain(answers.domain);
  const url = domain && addDomain(domain) ? `https://${domain}` : deployedUrl();
  console.log(
    `\nSign in and add your first site: ${url ?? 'open the peekaboo Worker in Cloudflare'}`,
  );
  console.log('A new address can take a few minutes to start working.');
}

async function install() {
  cpSync(fileURLToPath(new URL('app', import.meta.url)), copy, { recursive: true });
  await signIn();
  if (await spinner('Looking for Peekaboo', isInstalled, { done: false })) {
    await spinner('Updating Peekaboo', deploy, { done: 'Updated Peekaboo' });
  } else {
    await firstInstall();
  }
}

if (process.argv[2] === 'install') {
  try {
    await install();
  } catch (error) {
    console.error(`\n${error instanceof Error ? error.message : String(error)}`);
    console.error('Peekaboo was not fully installed. Fix the problem above and run this again.');
    process.exitCode = 1;
  }
} else {
  console.log('Usage: npx @onekind/peekaboo@latest install');
}
