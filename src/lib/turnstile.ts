const TURNSTILE_VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

export interface VerifyArgs {
  token: string;
  secret: string;
  remoteIp?: string;
  fetchImpl?: typeof fetch;
}

export async function verifyTurnstile({ token, secret, remoteIp, fetchImpl = fetch }: VerifyArgs): Promise<boolean> {
  if (!token) return false;
  try {
    const body = new FormData();
    body.append('secret', secret);
    body.append('response', token);
    if (remoteIp) body.append('remoteip', remoteIp);
    const res = await fetchImpl(TURNSTILE_VERIFY_URL, { method: 'POST', body });
    const data = await (res as Response).json() as { success?: boolean };
    return data.success === true;
  } catch {
    return false;
  }
}
