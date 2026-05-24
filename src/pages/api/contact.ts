import type { APIRoute } from 'astro';
import { Resend } from 'resend';
import { parseContactPayload, renderContactEmail } from '../../lib/contact';
import { verifyTurnstile } from '../../lib/turnstile';

export const prerender = false;

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

export const POST: APIRoute = async ({ request, locals, clientAddress }) => {
  // Cloudflare bindings live on locals.runtime.env at runtime; cast because
  // Astro's auto-generated `App.Locals` interface doesn't expose them here.
  const env = (locals as any)?.runtime?.env ?? import.meta.env;

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Invalid JSON body.' }, 400);
  }

  const parsed = parseContactPayload(body);
  if (!parsed.ok) {
    if (parsed.reason === 'spam') return json({ ok: true }); // silent for honeypot
    return json({ error: parsed.error }, 400);
  }

  const turnstileToken = typeof body['cf-turnstile-response'] === 'string'
    ? body['cf-turnstile-response']
    : '';
  const turnstileSecret = env.TURNSTILE_SECRET_KEY ?? '';
  if (turnstileSecret) {
    const ok = await verifyTurnstile({ token: turnstileToken, secret: turnstileSecret, remoteIp: clientAddress });
    if (!ok) return json({ error: 'Verification failed. Please refresh and try again.' }, 400);
  }

  const apiKey = env.RESEND_API_KEY;
  const to = env.CONTACT_TO_EMAIL;
  if (!apiKey || !to) {
    return json({ error: 'Email not configured.' }, 500);
  }

  const { subject, text } = renderContactEmail(parsed.value);
  try {
    const resend = new Resend(apiKey);
    const result = await resend.emails.send({
      from: 'Vine Club Site <noreply@inthevineclub.com>',
      to,
      replyTo: parsed.value.email,
      subject,
      text,
    });
    if (result.error) return json({ error: 'Send failed.' }, 502);
    return json({ ok: true });
  } catch {
    return json({ error: 'Send failed.' }, 502);
  }
};
