import { describe, it, expect, vi } from 'vitest';
import { verifyTurnstile } from './turnstile';

describe('verifyTurnstile', () => {
  it('returns true when Cloudflare responds with success', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      json: async () => ({ success: true }),
    });
    const ok = await verifyTurnstile({
      token: 'tok',
      secret: 'sec',
      remoteIp: '1.2.3.4',
      fetchImpl: fetchMock as any,
    });
    expect(ok).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('returns false when Cloudflare responds with failure', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      json: async () => ({ success: false }),
    });
    const ok = await verifyTurnstile({
      token: 'tok',
      secret: 'sec',
      fetchImpl: fetchMock as any,
    });
    expect(ok).toBe(false);
  });

  it('returns false on missing token', async () => {
    const ok = await verifyTurnstile({ token: '', secret: 'sec', fetchImpl: vi.fn() as any });
    expect(ok).toBe(false);
  });

  it('returns false on network error', async () => {
    const fetchMock = vi.fn().mockRejectedValue(new Error('boom'));
    const ok = await verifyTurnstile({ token: 't', secret: 's', fetchImpl: fetchMock as any });
    expect(ok).toBe(false);
  });
});
