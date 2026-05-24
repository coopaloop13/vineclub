#!/usr/bin/env node
import { execSync } from 'node:child_process';

export const REQUIRED_EMAIL = 'joshuarcooper@gmail.com';

export function isAuthorizedAccount(whoamiOutput) {
  if (!whoamiOutput) return false;
  return whoamiOutput.toLowerCase().includes(REQUIRED_EMAIL.toLowerCase());
}

export function isAuthorizedAccountId(actualId, expectedId) {
  if (!actualId || !expectedId) return false;
  return actualId.trim().toLowerCase() === expectedId.trim().toLowerCase();
}

function runWhoami() {
  try {
    return execSync('npx wrangler whoami', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  } catch (err) {
    return err.stdout?.toString() ?? '';
  }
}

function main() {
  const output = runWhoami();

  // Primary check: wrangler reports the email in its output.
  // This works when an API token has the `User → User Details → Read` permission.
  if (isAuthorizedAccount(output)) {
    console.log(`✓ Cloudflare auth check passed — ${REQUIRED_EMAIL}`);
    process.exit(0);
  }

  // Fallback for CI: API tokens often omit the email but expose account ID
  // via env. Compare against EXPECTED_CLOUDFLARE_ACCOUNT_ID (set in repo/CI).
  const expected = process.env.EXPECTED_CLOUDFLARE_ACCOUNT_ID;
  const actual = process.env.CLOUDFLARE_ACCOUNT_ID;
  if (expected && isAuthorizedAccountId(actual, expected)) {
    console.log(`✓ Cloudflare auth check passed — account ID match (${expected})`);
    process.exit(0);
  }

  console.error(
    '\n✗ Cloudflare account check FAILED\n' +
    `  Required account: ${REQUIRED_EMAIL}\n` +
    '\n' +
    '  Neither check succeeded:\n' +
    '    1. `wrangler whoami` did not report the required email.\n' +
    '       (For API tokens, this requires the "User → User Details → Read"\n' +
    '       permission scope. See docs/deployment.md.)\n' +
    '    2. CLOUDFLARE_ACCOUNT_ID does not match EXPECTED_CLOUDFLARE_ACCOUNT_ID.\n' +
    '\n' +
    '  Local fix:\n' +
    `    npx wrangler logout && npx wrangler login   # log in with ${REQUIRED_EMAIL}\n` +
    '\n' +
    '  CI fix:\n' +
    '    Set EXPECTED_CLOUDFLARE_ACCOUNT_ID in workflow env, or add the\n' +
    '    User Details:Read scope to the CLOUDFLARE_API_TOKEN.\n' +
    '\n' +
    '  See docs/deployment.md for full context.\n'
  );
  process.exit(1);
}

const isDirectRun = import.meta.url === `file://${process.argv[1]}`;
if (isDirectRun) main();
