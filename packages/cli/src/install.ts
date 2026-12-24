#!/usr/bin/env node
import { execFileSync, type StdioOptions } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const PASSWORD = 'DASH_PASSWORD';
const WRANGLER = join(
  dirname(createRequire(import.meta.url).resolve('wrangler/package.json')),
  'bin/wrangler.js',
);

// Wrangler writes the new database's id into its config, so it works on a copy.
const copy = mkdtempSync(join(tmpdir(), 'peekaboo-'));
const report = join(copy, 'deploy.ndjson');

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

function install() {
  cpSync(fileURLToPath(new URL('app', import.meta.url)), copy, { recursive: true });

  console.log(
    '\nPutting Peekaboo on your Cloudflare account. This also updates an existing one.\n',
  );
  wrangler(['deploy', 'main.js', '--no-bundle']);
  wrangler(['d1', 'migrations', 'apply', 'DB', '--remote', '--force']);
  if (!hasPassword()) {
    console.log('\nChoose the password for your dashboard. Use a long random one.');
    wrangler(['secret', 'put', PASSWORD]);
  }

  console.log(
    `\nPeekaboo is ready. Sign in and add your first site: ${deployedUrl() ?? 'see the address above'}`,
  );
  console.log('A new address can take a few minutes to start working.');
}

if (process.argv[2] === 'install') {
  try {
    install();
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
