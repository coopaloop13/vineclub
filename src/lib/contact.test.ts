import { describe, it, expect } from 'vitest';
import { parseContactPayload, type ContactInput } from './contact';

const valid: Record<string, string> = {
  name: 'Jane',
  email: 'jane@example.com',
  message: 'Hello there',
  interest: 'membership',
  company: '',
};

describe('parseContactPayload', () => {
  it('accepts valid input', () => {
    const result = parseContactPayload(valid);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.name).toBe('Jane');
      expect(result.value.interest).toBe('membership');
    }
  });

  it('rejects missing name', () => {
    const result = parseContactPayload({ ...valid, name: '' });
    expect(result.ok).toBe(false);
  });

  it('rejects invalid email', () => {
    const result = parseContactPayload({ ...valid, email: 'not-an-email' });
    expect(result.ok).toBe(false);
  });

  it('rejects empty message', () => {
    const result = parseContactPayload({ ...valid, message: '' });
    expect(result.ok).toBe(false);
  });

  it('rejects oversized message', () => {
    const result = parseContactPayload({ ...valid, message: 'x'.repeat(5001) });
    expect(result.ok).toBe(false);
  });

  it('flags honeypot fill as spam', () => {
    const result = parseContactPayload({ ...valid, company: 'I am a bot' });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toBe('spam');
  });

  it('defaults interest to general when missing', () => {
    const { interest: _, ...rest } = valid;
    const result = parseContactPayload(rest);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.value.interest).toBe('general');
  });

  it('rejects unknown interest values', () => {
    const result = parseContactPayload({ ...valid, interest: 'lol' });
    expect(result.ok).toBe(false);
  });
});
