#!/usr/bin/env node
import { execSync } from 'node:child_process';

export const REQUIRED_EMAIL = 'joshuarcooper@gmail.com';

export function isAuthorizedAccount(whoamiOutput) {
  if (!whoamiOutput) return false;
  return whoamiOutput.toLowerCase().includes(REQUIRED_EMAIL.toLowerCase());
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
  if (isAuthorizedAccount(output)) {
    console.log(`✓ Cloudflare auth check passed — ${REQUIRED_EMAIL}`);
    process.exit(0);
  }

  console.error(
    '\n✗ Cloudflare account check FAILED\n' +
    `  Required account: ${REQUIRED_EMAIL}\n` +
    '  Active session does not match.\n\n' +
    '  Fix:\n' +
    `    npx wrangler logout\n` +
    `    npx wrangler login   # log in with ${REQUIRED_EMAIL}\n\n` +
    '  See docs/superpowers/specs/2026-05-24-vineclub-redesign-design.md ("Deployment guardrails") for context.\n'
  );
  process.exit(1);
}

const isDirectRun = import.meta.url === `file://${process.argv[1]}`;
if (isDirectRun) main();
