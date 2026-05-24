// Mock for astro:content virtual module used in Vitest.
// Re-exports defineCollection from Astro's internal content config module
// and z from zod, matching what astro:content provides at runtime.
export { defineCollection } from '../../node_modules/astro/dist/content/config.js';
export { z } from 'zod';
