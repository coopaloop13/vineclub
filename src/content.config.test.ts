import { describe, it, expect } from 'vitest';
import { collections } from './content.config';

describe('blog collection schema', () => {
  const schema = (collections.blog as any).schema;

  it('accepts a valid post', () => {
    const result = schema.safeParse({
      title: 'Hello',
      date: '2026-05-24',
      excerpt: 'A short excerpt.',
    });
    expect(result.success).toBe(true);
  });

  it('rejects an excerpt over 280 chars', () => {
    const result = schema.safeParse({
      title: 'Hello',
      date: '2026-05-24',
      excerpt: 'x'.repeat(281),
    });
    expect(result.success).toBe(false);
  });

  it('rejects an empty title', () => {
    const result = schema.safeParse({
      title: '',
      date: '2026-05-24',
      excerpt: 'ok',
    });
    expect(result.success).toBe(false);
  });
});

describe('events collection schema', () => {
  const schema = (collections.events as any).schema;

  it('rejects a non-URL registerUrl', () => {
    const result = schema.safeParse({
      title: 'Lunch',
      date: '2026-06-09',
      location: 'San Diego',
      registerUrl: 'not-a-url',
      description: 'Monthly lunch',
    });
    expect(result.success).toBe(false);
  });

  it('accepts a valid event', () => {
    const result = schema.safeParse({
      title: 'Lunch',
      date: '2026-06-09',
      location: 'San Diego',
      registerUrl: 'https://thevineclub.systeme.io/event',
      description: 'Monthly lunch',
    });
    expect(result.success).toBe(true);
  });
});
