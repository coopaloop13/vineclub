// Mock for the `astro:content` virtual module so Vitest can load
// `content.config.ts` without an Astro runtime. Tests only inspect
// `.schema`, so `defineCollection` only needs to return its input.
export const defineCollection = <T>(config: T): T => config;
export { z } from 'zod';
