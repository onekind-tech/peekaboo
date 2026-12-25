#!/usr/bin/env node
import { execFileSync, type StdioOptions } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { fileURLToPath } from 'node:url';

const PASSWORD = 'DASH_PASSWORD';
const WRANGLER = join(
  dirname(createRequire(import.meta.url).resolve('wrangler/package.json')),
  'bin/wrangler.js',
);

// Wrangler writes the new database's id into its config, so it works on a copy.
const copy = mkdtempSync(join(tmpdir(), 'peekaboo-'));
const report = join(copy, 'deploy.ndjson');

const DEPLOY = ['deploy', 'main.js', '--no-bundle'];

const wrangler = (args: string[], stdio: StdioOptions = 'inherit') =>
  execFileSync(process.execPath, [WRANGLER, ...args], {
    cwd: join(copy, 'apps/api'),
    env: { ...process.env, WRANGLER_OUTPUT_FILE_PATH: report },
    stdio,
    encoding: 'utf8',
  });

function hasPassword(): boolean {
  const listed = wrangler(['secret', 'list', '--format', 'json'], ['inherit', 'pipe', 'inherit']);
  return (JSON.parse(listed) as Array<{ name: string }>).some(({ name }) => name === PASSWORD);
}

function deployedUrl(): string | undefined {
  const entries = readFileSync(report, 'utf8').trim().split('\n');
  return entries
    .map((line) => JSON.parse(line) as { type: string; targets?: string[] })
    .find(({ type }) => type === 'deploy')?.targets?.[0];
}

async function askDomain(): Promise<string> {
  if (!process.stdin.isTTY) return '';
  console.log(`
Do you want to use your own domain? It has to be on the same Cloudflare account.
Avoid names such as stats. or analytics., which ad blockers look for.`);
  const prompt = createInterface({ input: process.stdin, output: process.stdout });
  try {
    for (;;) {
      const answer = await prompt.question('Domain, such as peek.example.com (Enter to skip): ');
      const domain = answer
        .trim()
        .toLowerCase()
        .replace(/^https?:\/\/|\/+$/g, '');
      if (!domain || /^([a-z0-9-]+\.)+[a-z0-9-]+$/.test(domain)) return domain;
      console.log('That is not a domain.');
    }
  } finally {
    prompt.close();
  }
}

// Peekaboo already works without the domain, so a problem here does not fail the installation.
function addDomain(domain: string): boolean {
  try {
    wrangler([...DEPLOY, '--domain', domain]);
    return true;
  } catch {
    console.error(
      `\n${domain} was not added. You can still add it to the peekaboo Worker in the Cloudflare dashboard.`,
    );
    return false;
  }
}

async function install() {
  cpSync(fileURLToPath(new URL('app', import.meta.url)), copy, { recursive: true });

  console.log(
    '\nPutting Peekaboo on your Cloudflare account. This also updates an existing one.\n',
  );
  wrangler(DEPLOY);
  let url = deployedUrl();
  wrangler(['d1', 'migrations', 'apply', 'DB', '--remote', '--force']);
  if (!hasPassword()) {
    console.log('\nChoose the password for your dashboard. Use a long random one.');
    wrangler(['secret', 'put', PASSWORD]);
    const domain = await askDomain();
    if (domain && addDomain(domain)) url = `https://${domain}`;
  }

  console.log(
    `\nPeekaboo is ready. Sign in and add your first site: ${url ?? 'see the address above'}`,
  );
  console.log('A new address can take a few minutes to start working.');
}

if (process.argv[2] === 'install') {
  try {
    await install();
  } catch (error) {
    // Wrangler has already printed what went wrong.
    if (!(error instanceof Error && 'status' in error)) throw error;
    console.error('\nPeekaboo was not fully installed. Fix the problem above and run this again.');
    process.exitCode = 1;
  } finally {
    rmSync(copy, { recursive: true, force: true });
  }
} else {
  rmSync(copy, { recursive: true, force: true });
  console.log('Usage: npx @onekind/peekaboo install');
}
