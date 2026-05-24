const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const VALID_INTERESTS = ['general', 'membership', 'mastermind', 'events'] as const;
type Interest = typeof VALID_INTERESTS[number];

export interface ContactInput {
  name: string;
  email: string;
  phone?: string;
  interest: Interest;
  message: string;
}

export type ParseResult =
  | { ok: true; value: ContactInput }
  | { ok: false; reason: 'invalid' | 'spam'; error: string };

export function parseContactPayload(raw: Record<string, unknown>): ParseResult {
  if (typeof raw.company === 'string' && raw.company.trim() !== '') {
    return { ok: false, reason: 'spam', error: 'rejected' };
  }

  const name = typeof raw.name === 'string' ? raw.name.trim() : '';
  if (!name) return { ok: false, reason: 'invalid', error: 'Name is required.' };

  const email = typeof raw.email === 'string' ? raw.email.trim() : '';
  if (!EMAIL_RE.test(email)) return { ok: false, reason: 'invalid', error: 'A valid email is required.' };

  const message = typeof raw.message === 'string' ? raw.message.trim() : '';
  if (!message) return { ok: false, reason: 'invalid', error: 'Message is required.' };
  if (message.length > 5000) return { ok: false, reason: 'invalid', error: 'Message is too long.' };

  const rawInterest = typeof raw.interest === 'string' ? raw.interest : 'general';
  if (!VALID_INTERESTS.includes(rawInterest as Interest)) {
    return { ok: false, reason: 'invalid', error: 'Invalid interest selection.' };
  }

  const phone = typeof raw.phone === 'string' ? raw.phone.trim() : undefined;

  return {
    ok: true,
    value: {
      name,
      email,
      message,
      interest: rawInterest as Interest,
      ...(phone ? { phone } : {}),
    },
  };
}

export function renderContactEmail(input: ContactInput): { subject: string; text: string } {
  const subject = `[Vine Club site] ${input.interest} — ${input.name}`;
  const text = [
    `Name: ${input.name}`,
    `Email: ${input.email}`,
    input.phone ? `Phone: ${input.phone}` : null,
    `Interest: ${input.interest}`,
    '',
    'Message:',
    input.message,
  ].filter(Boolean).join('\n');
  return { subject, text };
}
