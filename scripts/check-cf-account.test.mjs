import { describe, it, expect } from 'vitest';
import { isAuthorizedAccount, REQUIRED_EMAIL } from './check-cf-account.mjs';

describe('isAuthorizedAccount', () => {
  it('accepts whoami output containing the required email', () => {
    const output = `
 ⛅️ wrangler 3.x
 Getting User settings...
 👋 You are logged in with an OAuth Token, associated with the email ${REQUIRED_EMAIL}.
 ┌────────────────────────────┐
 │ Account Name │ Account ID  │
 └────────────────────────────┘
`;
    expect(isAuthorizedAccount(output)).toBe(true);
  });

  it('rejects whoami output for a different account', () => {
    const output = 'logged in as josh.r.cooper@gmail.com';
    expect(isAuthorizedAccount(output)).toBe(false);
  });

  it('rejects empty output', () => {
    expect(isAuthorizedAccount('')).toBe(false);
  });

  it('rejects an unauthenticated session', () => {
    expect(isAuthorizedAccount('You are not authenticated.')).toBe(false);
  });

  it('exposes the required email so callers can show it in errors', () => {
    expect(REQUIRED_EMAIL).toBe('joshuarcooper@gmail.com');
  });
});
