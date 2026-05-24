# Vine Club Static Site Rewrite — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the current WordPress site at inthevineclub.com with a self-managed Astro static site deployed to Cloudflare Pages, preserving the existing look and feel, with a contact form (Resend) and an email signup that posts to Systeme.io.

**Architecture:** Astro 5 static site (zero JS by default), Tailwind v4 for styling, MDX content collections for the blog and events, one Cloudflare Pages Function for the contact form, deployed via GitHub Actions (using a `wrangler-action` step guarded by a Cloudflare-account check). Visual style is faithful to the current site: Playfair Display + Inter, `#181818` on white.

**Tech Stack:** Astro 5, TypeScript, Tailwind CSS v4 (via `@tailwindcss/vite`), `@astrojs/mdx`, `@astrojs/cloudflare` adapter, `resend` SDK, Cloudflare Turnstile, Cloudflare Pages, Vitest for tests, npm.

**Spec:** `docs/superpowers/specs/2026-05-24-vineclub-redesign-design.md`

**Hard requirement (from spec):** Cloudflare deploys MUST happen under the `joshuarcooper@gmail.com` account. A predeploy guard script enforces this for local deploys; the GitHub Actions deploy workflow runs the same guard before invoking `wrangler`.

---

## Phase 1 — Project scaffold

### Task 1: Initialize Astro + TypeScript project

**Files:**
- Create: `package.json`, `tsconfig.json`, `astro.config.mjs`, `.nvmrc`, `README.md`

- [ ] **Step 1: Initialize npm and install Astro**

Run from `/Users/joshcooper/Development/vineclub`:

```bash
npm init -y
npm install --save-exact astro@^5 typescript@^5
```

- [ ] **Step 2: Pin Node version**

Create `.nvmrc`:

```
20
```

- [ ] **Step 3: Create `tsconfig.json`**

```json
{
  "extends": "astro/tsconfigs/strict",
  "include": ["src/**/*", ".astro/**/*"],
  "exclude": ["dist"]
}
```

- [ ] **Step 4: Create minimal `astro.config.mjs`**

```js
import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://www.inthevineclub.com',
  output: 'static',
});
```

- [ ] **Step 5: Replace generated `package.json` scripts**

Edit `package.json` so the `scripts` block reads:

```json
{
  "scripts": {
    "dev": "astro dev",
    "build": "astro build",
    "preview": "astro preview",
    "check": "astro check",
    "test": "vitest run",
    "test:watch": "vitest"
  }
}
```

- [ ] **Step 6: Create `README.md` placeholder**

```markdown
# Vine Club

Static site for [inthevineclub.com](https://www.inthevineclub.com). Built with Astro, deployed to Cloudflare Pages.

See `docs/superpowers/specs/` for design and `docs/superpowers/plans/` for the implementation plan.

## Local dev

```bash
nvm use
npm install
npm run dev
```

## Deploy

Pushes to `main` trigger a GitHub Actions workflow that deploys to Cloudflare Pages. Before any wrangler call, `scripts/check-cf-account.mjs` verifies the active Cloudflare account is `joshuarcooper@gmail.com` (see `docs/deployment.md`).
```

- [ ] **Step 7: Verify install + build skeleton**

Run:

```bash
mkdir -p src/pages
cat > src/pages/index.astro <<'EOF'
---
---
<h1>placeholder</h1>
EOF
npm run build
```

Expected: build succeeds, produces `dist/index.html`. Delete the placeholder afterwards:

```bash
rm src/pages/index.astro
```

- [ ] **Step 8: Commit**

```bash
git add .
git commit -m "chore: scaffold Astro project"
```

---

### Task 2: Add Tailwind v4 with theme tokens from the spec

**Files:**
- Create: `src/styles/globals.css`
- Modify: `astro.config.mjs`, `package.json`

- [ ] **Step 1: Install Tailwind v4 (Vite plugin) and font packages**

```bash
npm install --save-exact tailwindcss@^4 @tailwindcss/vite@^4 @fontsource-variable/inter @fontsource-variable/playfair-display
```

- [ ] **Step 2: Wire Tailwind into Astro via Vite**

Replace `astro.config.mjs`:

```js
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: 'https://www.inthevineclub.com',
  output: 'static',
  vite: {
    plugins: [tailwindcss()],
  },
});
```

- [ ] **Step 3: Create `src/styles/globals.css` with the theme tokens from the spec**

```css
@import "tailwindcss";
@import "@fontsource-variable/inter/index.css";
@import "@fontsource-variable/playfair-display/index.css";

@theme {
  --color-ink: #181818;
  --color-canvas: #ffffff;
  --color-sand: #c9b89a;
  --color-quiet: #888888;

  --font-serif: "Playfair Display Variable", Georgia, serif;
  --font-sans: "Inter Variable", system-ui, -apple-system, sans-serif;

  --tracking-eyebrow: 0.2em;
  --tracking-button: 0.18em;
}

html {
  background: var(--color-canvas);
  color: var(--color-ink);
  font-family: var(--font-sans);
  -webkit-font-smoothing: antialiased;
}
```

- [ ] **Step 4: Commit**

```bash
git add .
git commit -m "chore: configure Tailwind v4 with vine club theme tokens"
```

---

### Task 3: Create BaseLayout

**Files:**
- Create: `src/layouts/BaseLayout.astro`

- [ ] **Step 1: Implement the layout**

Create `src/layouts/BaseLayout.astro`:

```astro
---
import '../styles/globals.css';
import Nav from '../components/Nav.astro';
import Footer from '../components/Footer.astro';

interface Props {
  title: string;
  description?: string;
  ogImage?: string;
}

const {
  title,
  description = 'The Vine Club — where women grow together.',
  ogImage = '/images/og-default.jpg',
} = Astro.props;

const siteName = 'The Vine Club';
const fullTitle = title === siteName ? title : `${title} — ${siteName}`;
---
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>{fullTitle}</title>
    <meta name="description" content={description} />
    <meta property="og:title" content={fullTitle} />
    <meta property="og:description" content={description} />
    <meta property="og:image" content={new URL(ogImage, Astro.site).toString()} />
    <meta property="og:type" content="website" />
    <meta name="twitter:card" content="summary_large_image" />
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
  </head>
  <body class="min-h-screen flex flex-col">
    <Nav />
    <main class="flex-1">
      <slot />
    </main>
    <Footer />
  </body>
</html>
```

- [ ] **Step 2: Add a placeholder favicon so the page doesn't 404**

Create `public/favicon.svg`:

```xml
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="#181818"><text x="50%" y="62%" text-anchor="middle" font-family="serif" font-style="italic" font-size="18">V</text></svg>
```

- [ ] **Step 3: Commit (build will fail until Nav and Footer exist — that's fine, do not run build yet)**

```bash
git add .
git commit -m "feat: add BaseLayout with SEO meta and theme styles"
```

---

### Task 4: Nav component

**Files:**
- Create: `src/components/Nav.astro`, `src/lib/nav-links.ts`

- [ ] **Step 1: Create the nav-links data file (single source of truth, reused by Footer)**

Create `src/lib/nav-links.ts`:

```ts
export interface NavLink {
  href: string;
  label: string;
}

export const navLinks: NavLink[] = [
  { href: '/about', label: 'About' },
  { href: '/membership', label: 'Membership' },
  { href: '/mastermind', label: 'Mastermind' },
  { href: '/events', label: 'Events' },
  { href: '/blog', label: 'Blog' },
  { href: '/contact', label: 'Contact' },
];
```

- [ ] **Step 2: Create the Nav component**

Create `src/components/Nav.astro`:

```astro
---
import { navLinks } from '../lib/nav-links';
const path = Astro.url.pathname;
---
<header class="border-b border-neutral-100">
  <nav class="max-w-6xl mx-auto flex items-center justify-between px-6 py-6">
    <a href="/" class="font-serif italic text-[22px] font-medium">the vine club</a>
    <ul class="hidden md:flex gap-7 text-[12px] uppercase tracking-[0.14em]">
      {navLinks.map(({ href, label }) => (
        <li>
          <a
            href={href}
            class:list={[
              'hover:text-quiet transition-colors',
              path.startsWith(href) ? 'text-ink' : 'text-ink/80',
            ]}
          >{label}</a>
        </li>
      ))}
    </ul>
    <details class="md:hidden relative">
      <summary class="list-none cursor-pointer text-[12px] uppercase tracking-[0.14em]">Menu</summary>
      <ul class="absolute right-0 mt-3 bg-white border border-neutral-100 shadow-lg py-3 min-w-[180px] z-10">
        {navLinks.map(({ href, label }) => (
          <li><a href={href} class="block px-4 py-2 text-[12px] uppercase tracking-[0.14em]">{label}</a></li>
        ))}
      </ul>
    </details>
  </nav>
</header>
```

- [ ] **Step 3: Commit**

```bash
git add .
git commit -m "feat: add Nav component with shared link config"
```

---

### Task 5: Footer component + smoke build

**Files:**
- Create: `src/components/Footer.astro`, `src/pages/index.astro` (temporary placeholder for smoke build)

- [ ] **Step 1: Create the Footer**

Create `src/components/Footer.astro`:

```astro
---
import { navLinks } from '../lib/nav-links';
const year = new Date().getFullYear();
---
<footer class="border-t border-neutral-100 mt-24">
  <div class="max-w-6xl mx-auto px-6 py-12 flex flex-col md:flex-row gap-8 md:items-end justify-between">
    <div>
      <div class="font-serif italic text-[22px] font-medium">the vine club</div>
      <p class="text-sm text-quiet mt-1">where women grow together</p>
    </div>
    <ul class="flex flex-wrap gap-x-6 gap-y-2 text-[12px] uppercase tracking-[0.14em]">
      {navLinks.map(({ href, label }) => (
        <li><a href={href} class="text-ink/80 hover:text-ink">{label}</a></li>
      ))}
    </ul>
    <p class="text-xs text-quiet">&copy; {year} The Vine Club</p>
  </div>
</footer>
```

- [ ] **Step 2: Create a minimal `/` page that uses BaseLayout (smoke test only — real content lands in Task 7)**

Create `src/pages/index.astro`:

```astro
---
import BaseLayout from '../layouts/BaseLayout.astro';
---
<BaseLayout title="The Vine Club">
  <section class="max-w-6xl mx-auto px-6 py-24">
    <h1 class="font-serif text-5xl">Hello, world.</h1>
  </section>
</BaseLayout>
```

- [ ] **Step 3: Build and verify**

```bash
npm run build
```

Expected: build succeeds; `dist/index.html` contains "Hello, world." and references the Nav/Footer markup. If the Tailwind tokens didn't apply, fix `globals.css` before continuing.

- [ ] **Step 4: Spot-check in the browser**

```bash
npm run dev
```

Open http://localhost:4321 — confirm: nav renders with "the vine club" logo, link list visible, "Hello, world." in Playfair Display. Stop the dev server.

- [ ] **Step 5: Commit**

```bash
git add .
git commit -m "feat: add Footer and smoke-test BaseLayout end-to-end"
```

---

## Phase 2 — Content collections

### Task 6: Blog + Events content collections

**Files:**
- Create: `src/content.config.ts`, `src/content/blog/.gitkeep`, `src/content/events/.gitkeep`
- Test: `src/content.config.test.ts`

- [ ] **Step 1: Install Vitest**

```bash
npm install --save-exact --save-dev vitest@^2
```

- [ ] **Step 2: Create the content config with schemas**

Create `src/content.config.ts`:

```ts
import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const blog = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/blog' }),
  schema: z.object({
    title: z.string().min(1),
    date: z.coerce.date(),
    excerpt: z.string().min(1).max(280),
    cover: z.string().optional(),
    draft: z.boolean().default(false),
  }),
});

const events = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/events' }),
  schema: z.object({
    title: z.string().min(1),
    date: z.coerce.date(),
    location: z.string().min(1),
    registerUrl: z.string().url(),
    description: z.string().min(1).max(500),
  }),
});

export const collections = { blog, events };
```

- [ ] **Step 3: Add gitkeep files so empty dirs are tracked**

```bash
mkdir -p src/content/blog src/content/events
touch src/content/blog/.gitkeep src/content/events/.gitkeep
```

- [ ] **Step 4: Add `@astrojs/mdx` integration**

```bash
npx astro add mdx --yes
```

This updates `astro.config.mjs` automatically. Verify the diff contains `import mdx from '@astrojs/mdx'` and `integrations: [mdx()]`.

- [ ] **Step 5: Verify content collections load correctly via build**

Create a temporary post to prove schemas work:

```bash
cat > src/content/blog/hello.md <<'EOF'
---
title: Hello, blog
date: 2026-05-24
excerpt: A placeholder post that proves the schema validates.
---

This is a placeholder.
EOF
```

Run:

```bash
npm run build
```

Expected: build succeeds, no schema errors. Delete the placeholder:

```bash
rm src/content/blog/hello.md
```

- [ ] **Step 6: Add a schema-validation test**

Create `src/content.config.test.ts`:

```ts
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
```

- [ ] **Step 7: Run the tests**

```bash
npm test
```

Expected: 5 tests pass.

- [ ] **Step 8: Commit**

```bash
git add .
git commit -m "feat: add blog + events content collections with schema tests"
```

---

## Phase 3 — Static pages

Each of Tasks 7–11 follows the same pattern: build a focused, faithful-to-spec page using BaseLayout, then verify visually. Content copy is lifted from the live site where available; placeholder copy is clearly marked `TODO(content)` for the user to refine after launch.

### Task 7: Home page

**Files:**
- Create: `src/components/Hero.astro`, `src/components/Eyebrow.astro`, `src/components/Button.astro`
- Replace: `src/pages/index.astro`

- [ ] **Step 1: Create the Eyebrow primitive**

Create `src/components/Eyebrow.astro`:

```astro
---
interface Props { children?: any }
---
<div class="text-[11px] tracking-[0.2em] uppercase text-quiet">
  <slot />
</div>
```

- [ ] **Step 2: Create the Button primitive**

Create `src/components/Button.astro`:

```astro
---
interface Props {
  href: string;
  variant?: 'primary' | 'outline';
  external?: boolean;
}
const { href, variant = 'primary', external = false } = Astro.props;
const base = 'inline-block px-7 py-3.5 text-[11px] tracking-[0.2em] uppercase font-medium no-underline transition-colors';
const styles = variant === 'primary'
  ? 'bg-ink text-white hover:bg-ink/90'
  : 'border border-ink text-ink hover:bg-ink hover:text-white';
const rel = external ? 'noopener noreferrer' : undefined;
const target = external ? '_blank' : undefined;
---
<a href={href} class:list={[base, styles]} rel={rel} target={target}>
  <slot />
</a>
```

- [ ] **Step 3: Create the Hero component**

Create `src/components/Hero.astro`:

```astro
---
import Eyebrow from './Eyebrow.astro';
import Button from './Button.astro';
---
<section class="grid md:grid-cols-[1.05fr_0.95fr] min-h-[480px] border-b border-neutral-100">
  <div class="px-8 md:px-14 py-20 flex flex-col justify-center">
    <Eyebrow>The Vine Club</Eyebrow>
    <h1 class="font-serif text-5xl md:text-6xl leading-[1.04] tracking-tight mt-6 mb-7">
      where women <em class="italic">grow together</em>
    </h1>
    <p class="text-[17px] leading-[1.65] text-neutral-700 max-w-md mb-9">
      Thoughtfully crafted events and experiences that help you build your business in the right room.
    </p>
    <div class="flex flex-wrap gap-3.5">
      <Button href="/membership">Become a member</Button>
      <Button href="/mastermind" variant="outline">Our mastermind</Button>
    </div>
  </div>
  <div class="bg-sand min-h-[300px] md:min-h-0 flex items-end justify-start p-8">
    <span class="text-white/60 text-[11px] tracking-[0.18em] uppercase">[ hero photo — replace public/images/hero.jpg ]</span>
  </div>
</section>
```

- [ ] **Step 4: Replace `src/pages/index.astro` with the real homepage**

```astro
---
import BaseLayout from '../layouts/BaseLayout.astro';
import Hero from '../components/Hero.astro';
import Eyebrow from '../components/Eyebrow.astro';
import Button from '../components/Button.astro';
import EmailSignup from '../components/EmailSignup.astro';
---
<BaseLayout title="The Vine Club" description="Where women grow together. A community and mastermind for women building real businesses.">
  <Hero />

  <section class="max-w-3xl mx-auto px-6 py-24 text-center">
    <Eyebrow>The Membership</Eyebrow>
    <h2 class="font-serif italic text-3xl md:text-4xl leading-snug mt-5 mb-5">
      A curated community built to make your business feel <em>lighter</em> and your next steps <em>clearer.</em>
    </h2>
    <p class="text-neutral-700 leading-relaxed mb-7">
      Inside The Vine Club, you'll find clarity, connection, and the kind of momentum you don't get from surface-level networking or awkward elevator pitches.
    </p>
    <Button href="/membership" variant="outline">Learn more</Button>
  </section>

  <section class="max-w-3xl mx-auto px-6 py-24 text-center border-t border-neutral-100">
    <Eyebrow>The Mastermind</Eyebrow>
    <h2 class="font-serif italic text-3xl md:text-4xl leading-snug mt-5 mb-5">
      The Vine Masters is on fire right now, and you can join in the next round.
    </h2>
    <p class="text-neutral-700 leading-relaxed mb-7">
      If you've been feeling FOMO, it's your chance to get yourself in the room.
    </p>
    <Button href="/mastermind" variant="outline">Apply</Button>
  </section>

  <section class="max-w-3xl mx-auto px-6 py-24 text-center border-t border-neutral-100">
    <Eyebrow>Newsletter</Eyebrow>
    <h2 class="font-serif text-3xl md:text-4xl leading-snug mt-5 mb-5">
      Want first dibs on events, retreats, and membership updates?
    </h2>
    <p class="text-neutral-700 leading-relaxed mb-7">
      Consider this your official invitation to stay connected. We only send emails you'll love to see in your inbox.
    </p>
    <EmailSignup />
  </section>
</BaseLayout>
```

Note: `EmailSignup` is created in Task 12. Build will fail in Step 5 below if Task 12 hasn't run — that's expected; the import will be commented in the meantime.

- [ ] **Step 5: Comment out EmailSignup temporarily so the build passes now**

In `src/pages/index.astro`, change the import and the usage:

```astro
---
import BaseLayout from '../layouts/BaseLayout.astro';
import Hero from '../components/Hero.astro';
import Eyebrow from '../components/Eyebrow.astro';
import Button from '../components/Button.astro';
// import EmailSignup from '../components/EmailSignup.astro';
---
```

And in the newsletter section, replace `<EmailSignup />` with `<p class="text-quiet text-sm">[ email signup — Task 12 ]</p>`. Task 12 will uncomment.

- [ ] **Step 6: Build and visually verify**

```bash
npm run build && npm run dev
```

Open http://localhost:4321 — confirm Hero renders, italic Playfair Display headlines, ink/white/sand color palette. Stop the dev server.

- [ ] **Step 7: Commit**

```bash
git add .
git commit -m "feat: add homepage with Hero, Eyebrow, Button primitives"
```

---

### Task 8: About page

**Files:**
- Create: `src/pages/about.astro`

- [ ] **Step 1: Implement the page**

```astro
---
import BaseLayout from '../layouts/BaseLayout.astro';
import Eyebrow from '../components/Eyebrow.astro';
---
<BaseLayout title="About" description="About The Vine Club and the women behind it.">
  <section class="max-w-3xl mx-auto px-6 py-24">
    <Eyebrow>About</Eyebrow>
    <h1 class="font-serif text-4xl md:text-5xl leading-tight mt-5 mb-10">
      We gather women who are building real businesses, then we skip the small talk and get straight to the <em class="italic">good stuff.</em>
    </h1>
    <div class="prose prose-neutral max-w-none text-[17px] leading-[1.7]">
      <p>
        The Vine Club exists because surface-level networking doesn't move the needle. We curate rooms of women
        who are seriously building — founders, operators, freelancers running real revenue — and we create the
        conditions for honest conversation, real introductions, and meaningful momentum.
      </p>
      <p class="text-quiet text-sm mt-12">
        <em>TODO(content): replace placeholder paragraphs above with the founder bio / story your wife wants on this page.</em>
      </p>
    </div>
  </section>
</BaseLayout>
```

- [ ] **Step 2: Build, visit /about, commit**

```bash
npm run build
git add . && git commit -m "feat: add About page"
```

---

### Task 9: Membership page

**Files:**
- Create: `src/pages/membership.astro`

- [ ] **Step 1: Implement the page**

```astro
---
import BaseLayout from '../layouts/BaseLayout.astro';
import Eyebrow from '../components/Eyebrow.astro';
import Button from '../components/Button.astro';

const MEMBERSHIP_URL = 'https://thevineclub.systeme.io/foundingmembers';
---
<BaseLayout title="Membership" description="Monthly connection, honest conversation, and the kind of community that helps you make real moves in your business.">
  <section class="max-w-3xl mx-auto px-6 py-24">
    <Eyebrow>The Membership</Eyebrow>
    <h1 class="font-serif text-4xl md:text-5xl leading-tight mt-5 mb-7">
      Monthly connection, honest conversation, and the kind of community that helps you make <em class="italic">real moves</em> in your business.
    </h1>

    <div class="grid md:grid-cols-2 gap-10 my-14">
      <div class="border border-neutral-200 p-8">
        <Eyebrow>Founding Members</Eyebrow>
        <div class="font-serif text-3xl mt-4 mb-2">$79<span class="text-base text-quiet">/mo</span></div>
        <p class="text-sm text-quiet">First 30 members only</p>
      </div>
      <div class="border border-neutral-200 p-8">
        <Eyebrow>Standard</Eyebrow>
        <div class="font-serif text-3xl mt-4 mb-2">$97<span class="text-base text-quiet">/mo</span></div>
        <p class="text-sm text-quiet">After founding spots fill</p>
      </div>
    </div>

    <h2 class="font-serif text-2xl mb-4">Included for every member</h2>
    <ul class="list-disc pl-6 space-y-2 text-[17px] mb-12">
      <li>Monthly in-person lunches (second Tuesday)</li>
      <li>Virtual training calls (fourth Tuesday)</li>
      <li>Member directory access</li>
      <li>Partner perks</li>
      <li>Event pricing discounts</li>
    </ul>

    <h2 class="font-serif text-2xl mb-4">Requirements</h2>
    <ul class="list-disc pl-6 space-y-2 text-[17px] mb-12">
      <li>12-month commitment (non-refundable, non-pausable)</li>
      <li>Established business ownership</li>
      <li>Monthly attendance at in-person gatherings</li>
      <li>Participation in virtual training calls</li>
    </ul>

    <div class="text-center pt-4">
      <Button href={MEMBERSHIP_URL} external>Become a member</Button>
    </div>
  </section>
</BaseLayout>
```

- [ ] **Step 2: Build, commit**

```bash
npm run build
git add . && git commit -m "feat: add Membership page with Systeme.io CTA"
```

---

### Task 10: Mastermind page

**Files:**
- Create: `src/pages/mastermind.astro`

- [ ] **Step 1: Implement the page**

```astro
---
import BaseLayout from '../layouts/BaseLayout.astro';
import Eyebrow from '../components/Eyebrow.astro';
import Button from '../components/Button.astro';

const MASTERMIND_URL = 'https://thevineclub.systeme.io/foundingmembers'; // TODO(content): replace with mastermind-specific URL when ready
---
<BaseLayout title="Mastermind — The Vine Masters" description="The Vine Masters is a cohort-based mastermind for women building real businesses.">
  <section class="max-w-3xl mx-auto px-6 py-24">
    <Eyebrow>The Mastermind</Eyebrow>
    <h1 class="font-serif text-4xl md:text-5xl leading-tight mt-5 mb-7">
      The Vine Masters
    </h1>
    <p class="text-xl text-neutral-700 leading-relaxed mb-12">
      Our mastermind was too good, so we built a brand new membership to allow more women to experience the magic. The Vine Masters is the original — small, cohort-based, deeply focused.
    </p>

    <div class="prose prose-neutral max-w-none text-[17px] leading-[1.7]">
      <p class="text-quiet text-sm">
        <em>TODO(content): drop in cohort details — duration, format, application window, price.</em>
      </p>
    </div>

    <div class="text-center pt-12">
      <Button href={MASTERMIND_URL} external>Apply for the next round</Button>
    </div>
  </section>
</BaseLayout>
```

- [ ] **Step 2: Build, commit**

```bash
npm run build
git add . && git commit -m "feat: add Mastermind page"
```

---

### Task 11: Events page (stub that renders the collection when populated)

**Files:**
- Create: `src/pages/events.astro`, `src/components/EventCard.astro`

- [ ] **Step 1: Create the EventCard**

Create `src/components/EventCard.astro`:

```astro
---
import Button from './Button.astro';

interface Props {
  title: string;
  date: Date;
  location: string;
  registerUrl: string;
  description: string;
}
const { title, date, location, registerUrl, description } = Astro.props;
const formatted = date.toLocaleDateString('en-US', { weekday: 'short', month: 'long', day: 'numeric', year: 'numeric' });
---
<article class="border-b border-neutral-100 py-10 grid md:grid-cols-[180px_1fr_auto] gap-6 md:items-start">
  <div>
    <div class="text-quiet text-[11px] tracking-[0.2em] uppercase mb-1">Date</div>
    <div class="font-serif text-xl">{formatted}</div>
  </div>
  <div>
    <h2 class="font-serif text-2xl mb-2">{title}</h2>
    <p class="text-quiet text-sm mb-3">{location}</p>
    <p class="text-neutral-700 leading-relaxed">{description}</p>
  </div>
  <div class="md:pt-1"><Button href={registerUrl} variant="outline" external>Register</Button></div>
</article>
```

- [ ] **Step 2: Create the events page**

Create `src/pages/events.astro`:

```astro
---
import BaseLayout from '../layouts/BaseLayout.astro';
import Eyebrow from '../components/Eyebrow.astro';
import EventCard from '../components/EventCard.astro';
import { getCollection } from 'astro:content';

const all = await getCollection('events');
const upcoming = all
  .filter(e => e.data.date >= new Date())
  .sort((a, b) => a.data.date.getTime() - b.data.date.getTime());
---
<BaseLayout title="Events" description="Upcoming Vine Club gatherings, retreats, and trainings.">
  <section class="max-w-3xl mx-auto px-6 py-24">
    <Eyebrow>Events</Eyebrow>
    <h1 class="font-serif text-4xl md:text-5xl leading-tight mt-5 mb-10">
      What's coming up.
    </h1>

    {upcoming.length === 0 ? (
      <div class="text-center py-16 border border-dashed border-neutral-200">
        <p class="font-serif italic text-2xl mb-3">Calendar coming soon.</p>
        <p class="text-quiet">Want first word? Subscribe at the bottom of the homepage.</p>
      </div>
    ) : (
      <div>
        {upcoming.map(e => (
          <EventCard
            title={e.data.title}
            date={e.data.date}
            location={e.data.location}
            registerUrl={e.data.registerUrl}
            description={e.data.description}
          />
        ))}
      </div>
    )}
  </section>
</BaseLayout>
```

- [ ] **Step 3: Build, verify empty-state renders, commit**

```bash
npm run build
git add . && git commit -m "feat: add Events page with empty-state and collection rendering"
```

---

## Phase 4 — Forms

### Task 12: EmailSignup component (posts to Systeme.io)

**Files:**
- Create: `src/components/EmailSignup.astro`, `.env.example`
- Modify: `src/pages/index.astro`

- [ ] **Step 1: Create `.env.example` (no secrets, just names)**

Create `.env.example`:

```
# Public — exposed in client bundle
PUBLIC_SYSTEME_FORM_ENDPOINT=
PUBLIC_TURNSTILE_SITE_KEY=

# Secret — server-only
RESEND_API_KEY=
CONTACT_TO_EMAIL=
TURNSTILE_SECRET_KEY=
```

- [ ] **Step 2: Create the EmailSignup component**

Create `src/components/EmailSignup.astro`:

```astro
---
const endpoint = import.meta.env.PUBLIC_SYSTEME_FORM_ENDPOINT ?? '';
---
<form class="email-signup max-w-md mx-auto" data-endpoint={endpoint}>
  <div class="grid sm:grid-cols-2 gap-3 mb-3">
    <input
      name="first_name"
      placeholder="First name"
      required
      class="border border-neutral-300 px-4 py-3 text-sm focus:outline-none focus:border-ink"
    />
    <input
      name="last_name"
      placeholder="Last name"
      required
      class="border border-neutral-300 px-4 py-3 text-sm focus:outline-none focus:border-ink"
    />
  </div>
  <input
    type="email"
    name="email"
    placeholder="Email address"
    required
    class="w-full border border-neutral-300 px-4 py-3 text-sm focus:outline-none focus:border-ink mb-3"
  />
  <button
    type="submit"
    class="w-full bg-ink text-white py-3.5 text-[11px] tracking-[0.2em] uppercase font-medium hover:bg-ink/90 transition-colors"
  >Subscribe</button>
  <p class="signup-message text-sm mt-3 hidden"></p>
</form>

<script>
  document.querySelectorAll<HTMLFormElement>('.email-signup').forEach((form) => {
    const endpoint = form.dataset.endpoint;
    const message = form.querySelector<HTMLParagraphElement>('.signup-message')!;

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      message.classList.add('hidden');

      if (!endpoint) {
        message.textContent = 'Signup is being set up. Email hi@inthevineclub.com to subscribe.';
        message.className = 'signup-message text-sm mt-3 text-quiet';
        return;
      }

      const data = new FormData(form);
      try {
        const res = await fetch(endpoint, { method: 'POST', body: data });
        if (!res.ok) throw new Error(String(res.status));
        form.reset();
        message.textContent = "You're in. Watch your inbox.";
        message.className = 'signup-message text-sm mt-3 text-ink';
      } catch {
        message.textContent = 'Something went wrong. Try again or email hi@inthevineclub.com.';
        message.className = 'signup-message text-sm mt-3 text-red-700';
      }
    });
  });
</script>
```

- [ ] **Step 3: Uncomment the EmailSignup import + usage in `src/pages/index.astro`**

Restore the import and replace the placeholder:

```astro
---
import BaseLayout from '../layouts/BaseLayout.astro';
import Hero from '../components/Hero.astro';
import Eyebrow from '../components/Eyebrow.astro';
import Button from '../components/Button.astro';
import EmailSignup from '../components/EmailSignup.astro';
---
```

In the newsletter section replace the placeholder `<p>` with `<EmailSignup />`.

- [ ] **Step 4: Build, commit**

```bash
npm run build
git add . && git commit -m "feat: add EmailSignup component wired to Systeme.io endpoint"
```

---

### Task 13: ContactForm component (markup + submit handler)

**Files:**
- Create: `src/components/ContactForm.astro`, `src/pages/contact.astro`

- [ ] **Step 1: Create the ContactForm**

Create `src/components/ContactForm.astro`:

```astro
---
const turnstileSiteKey = import.meta.env.PUBLIC_TURNSTILE_SITE_KEY ?? '';
---
<form class="contact-form max-w-xl mx-auto" novalidate>
  <input type="text" name="company" tabindex="-1" autocomplete="off" class="hidden" aria-hidden="true" />

  <div class="grid sm:grid-cols-2 gap-4 mb-4">
    <label class="block">
      <span class="text-sm text-quiet">Name</span>
      <input name="name" required class="mt-1 w-full border border-neutral-300 px-4 py-3 text-sm focus:outline-none focus:border-ink" />
    </label>
    <label class="block">
      <span class="text-sm text-quiet">Email</span>
      <input type="email" name="email" required class="mt-1 w-full border border-neutral-300 px-4 py-3 text-sm focus:outline-none focus:border-ink" />
    </label>
  </div>

  <label class="block mb-4">
    <span class="text-sm text-quiet">Phone (optional)</span>
    <input name="phone" class="mt-1 w-full border border-neutral-300 px-4 py-3 text-sm focus:outline-none focus:border-ink" />
  </label>

  <label class="block mb-4">
    <span class="text-sm text-quiet">I'm interested in</span>
    <select name="interest" class="mt-1 w-full border border-neutral-300 px-4 py-3 text-sm focus:outline-none focus:border-ink">
      <option value="general">General</option>
      <option value="membership">Membership</option>
      <option value="mastermind">Mastermind</option>
      <option value="events">Events</option>
    </select>
  </label>

  <label class="block mb-4">
    <span class="text-sm text-quiet">Message</span>
    <textarea name="message" required rows="6" maxlength="5000" class="mt-1 w-full border border-neutral-300 px-4 py-3 text-sm focus:outline-none focus:border-ink"></textarea>
  </label>

  <div class="cf-turnstile mb-4" data-sitekey={turnstileSiteKey}></div>

  <button type="submit" class="bg-ink text-white px-7 py-3.5 text-[11px] tracking-[0.2em] uppercase font-medium hover:bg-ink/90 transition-colors">Send message</button>
  <p class="contact-message text-sm mt-3 hidden"></p>
</form>

{turnstileSiteKey && (
  <script is:inline src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer></script>
)}

<script>
  document.querySelectorAll<HTMLFormElement>('.contact-form').forEach((form) => {
    const message = form.querySelector<HTMLParagraphElement>('.contact-message')!;

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      message.classList.add('hidden');

      const formData = new FormData(form);
      const payload = Object.fromEntries(formData.entries());

      try {
        const res = await fetch('/api/contact', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });

        if (res.ok) {
          form.reset();
          (window as any).turnstile?.reset();
          message.textContent = "Thanks — we'll be in touch soon.";
          message.className = 'contact-message text-sm mt-3 text-ink';
        } else {
          const body = await res.json().catch(() => ({}));
          message.textContent = body.error ?? 'Something went wrong. Email hi@inthevineclub.com instead.';
          message.className = 'contact-message text-sm mt-3 text-red-700';
        }
      } catch {
        message.textContent = 'Network error. Email hi@inthevineclub.com instead.';
        message.className = 'contact-message text-sm mt-3 text-red-700';
      }
    });
  });
</script>
```

- [ ] **Step 2: Create the contact page**

Create `src/pages/contact.astro`:

```astro
---
import BaseLayout from '../layouts/BaseLayout.astro';
import Eyebrow from '../components/Eyebrow.astro';
import ContactForm from '../components/ContactForm.astro';
---
<BaseLayout title="Contact" description="Get in touch with The Vine Club.">
  <section class="max-w-3xl mx-auto px-6 py-24">
    <Eyebrow>Contact</Eyebrow>
    <h1 class="font-serif text-4xl md:text-5xl leading-tight mt-5 mb-4">Say hello.</h1>
    <p class="text-neutral-700 mb-12">Membership questions, mastermind applications, partnerships, or just to introduce yourself — drop us a note.</p>
    <ContactForm />
  </section>
</BaseLayout>
```

- [ ] **Step 3: Build, commit**

```bash
npm run build
git add . && git commit -m "feat: add ContactForm component and /contact page"
```

---

### Task 14: Pages Function `/api/contact` — validation and routing logic (TDD)

This task isolates the pure logic (parse, validate, build email) into a tested module. The Cloudflare-specific wrapper that calls it is Task 15.

**Files:**
- Create: `src/lib/contact.ts`
- Test: `src/lib/contact.test.ts`

- [ ] **Step 1: Write the failing tests**

Create `src/lib/contact.test.ts`:

```ts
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
```

- [ ] **Step 2: Run tests and verify they fail (module doesn't exist yet)**

```bash
npm test
```

Expected: all tests fail with "Cannot find module './contact'".

- [ ] **Step 3: Implement `src/lib/contact.ts`**

```ts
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
```

- [ ] **Step 4: Run tests and verify they pass**

```bash
npm test
```

Expected: all 8 tests pass.

- [ ] **Step 5: Commit**

```bash
git add .
git commit -m "feat: add contact payload validation + email rendering (TDD)"
```

---

### Task 15: Wire contact logic into a Cloudflare Pages Function

**Files:**
- Modify: `astro.config.mjs`, `package.json`
- Create: `src/pages/api/contact.ts`, `src/lib/turnstile.ts`, `src/lib/turnstile.test.ts`

- [ ] **Step 1: Install Cloudflare adapter and Resend SDK**

```bash
npm install --save-exact @astrojs/cloudflare@^11 resend@^4
```

- [ ] **Step 2: Switch Astro to hybrid output so individual API routes can be server-rendered**

Edit `astro.config.mjs`:

```js
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import mdx from '@astrojs/mdx';
import cloudflare from '@astrojs/cloudflare';

export default defineConfig({
  site: 'https://www.inthevineclub.com',
  output: 'static',
  adapter: cloudflare({ imageService: 'compile' }),
  integrations: [mdx()],
  vite: {
    plugins: [tailwindcss()],
  },
});
```

- [ ] **Step 3: Write the turnstile-verifier tests first**

Create `src/lib/turnstile.test.ts`:

```ts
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
```

- [ ] **Step 4: Run tests; verify they fail (module missing)**

```bash
npm test
```

Expected: turnstile tests fail with "Cannot find module './turnstile'". Existing tests still pass.

- [ ] **Step 5: Implement `src/lib/turnstile.ts`**

```ts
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
```

- [ ] **Step 6: Run tests; verify they pass**

```bash
npm test
```

Expected: turnstile tests pass; contact tests still pass.

- [ ] **Step 7: Implement the Pages Function endpoint**

Create `src/pages/api/contact.ts`:

```ts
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
  // Cloudflare bindings live on locals.runtime.env in @astrojs/cloudflare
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
    ? body['cf-turnstile-response'] as string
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
```

- [ ] **Step 8: Update ContactForm to include the Turnstile token in the payload**

Edit `src/components/ContactForm.astro`, change the submit handler `payload` assembly:

Replace:
```ts
        const formData = new FormData(form);
        const payload = Object.fromEntries(formData.entries());
```
With:
```ts
        const formData = new FormData(form);
        const payload = Object.fromEntries(formData.entries());
        const tsField = form.querySelector<HTMLInputElement>('input[name="cf-turnstile-response"]');
        if (tsField) payload['cf-turnstile-response'] = tsField.value;
```

- [ ] **Step 9: Build to verify the adapter wires correctly**

```bash
npm run build
```

Expected: build succeeds and the output reports a Pages Function for `/api/contact`. If it complains about missing env vars, add empty values to a local `.env` file for dev only.

- [ ] **Step 10: Commit**

```bash
git add .
git commit -m "feat: add /api/contact Pages Function with Turnstile + Resend"
```

---

### Task 16: Inline contact form on Home and Membership

**Files:**
- Modify: `src/pages/index.astro`, `src/pages/membership.astro`

- [ ] **Step 1: Add a contact section to `src/pages/index.astro` (just before the closing `</BaseLayout>`)**

Add this section after the newsletter section:

```astro
  <section class="max-w-3xl mx-auto px-6 py-24 text-center border-t border-neutral-100">
    <Eyebrow>Contact</Eyebrow>
    <h2 class="font-serif text-3xl md:text-4xl leading-snug mt-5 mb-7">Have a question?</h2>
    <ContactForm />
  </section>
```

And add the import at the top:

```astro
import ContactForm from '../components/ContactForm.astro';
```

- [ ] **Step 2: Do the same in `src/pages/membership.astro` — add the contact section before `</BaseLayout>` and the import**

```astro
import ContactForm from '../components/ContactForm.astro';
```

Section markup:

```astro
    <div class="border-t border-neutral-100 mt-16 pt-16">
      <Eyebrow>Questions?</Eyebrow>
      <h2 class="font-serif text-3xl mt-3 mb-7">Drop us a line.</h2>
      <ContactForm />
    </div>
```

- [ ] **Step 3: Build, commit**

```bash
npm run build
git add . && git commit -m "feat: inline contact form on Home and Membership"
```

---

## Phase 5 — Blog rendering

### Task 17: Blog index + post page

**Files:**
- Create: `src/pages/blog/index.astro`, `src/pages/blog/[...slug].astro`

- [ ] **Step 1: Blog index**

Create `src/pages/blog/index.astro`:

```astro
---
import BaseLayout from '../../layouts/BaseLayout.astro';
import Eyebrow from '../../components/Eyebrow.astro';
import { getCollection } from 'astro:content';

const posts = (await getCollection('blog'))
  .filter(p => !p.data.draft)
  .sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
---
<BaseLayout title="Blog" description="Writing from The Vine Club.">
  <section class="max-w-3xl mx-auto px-6 py-24">
    <Eyebrow>Writing</Eyebrow>
    <h1 class="font-serif text-4xl md:text-5xl leading-tight mt-5 mb-12">Notes from the vine.</h1>

    {posts.length === 0 ? (
      <p class="text-quiet italic">No posts yet — check back soon.</p>
    ) : (
      <ul class="divide-y divide-neutral-100">
        {posts.map(p => (
          <li class="py-8">
            <p class="text-quiet text-[11px] tracking-[0.2em] uppercase mb-2">
              {p.data.date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
            </p>
            <h2 class="font-serif text-2xl mb-2"><a href={`/blog/${p.id}`} class="hover:underline">{p.data.title}</a></h2>
            <p class="text-neutral-700">{p.data.excerpt}</p>
          </li>
        ))}
      </ul>
    )}
  </section>
</BaseLayout>
```

- [ ] **Step 2: Post page**

Create `src/pages/blog/[...slug].astro`:

```astro
---
import BaseLayout from '../../layouts/BaseLayout.astro';
import Eyebrow from '../../components/Eyebrow.astro';
import { getCollection, render } from 'astro:content';

export async function getStaticPaths() {
  const posts = await getCollection('blog');
  return posts.map(post => ({ params: { slug: post.id }, props: { post } }));
}

const { post } = Astro.props;
const { Content } = await render(post);
---
<BaseLayout title={post.data.title} description={post.data.excerpt}>
  <article class="max-w-2xl mx-auto px-6 py-24">
    <Eyebrow>{post.data.date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</Eyebrow>
    <h1 class="font-serif text-4xl md:text-5xl leading-tight mt-5 mb-12">{post.data.title}</h1>
    <div class="prose prose-neutral max-w-none text-[17px] leading-[1.75]">
      <Content />
    </div>
  </article>
</BaseLayout>
```

- [ ] **Step 3: Install `@tailwindcss/typography` so `.prose` styles work**

```bash
npm install --save-exact @tailwindcss/typography@^0.5
```

Append to `src/styles/globals.css` (after the existing imports):

```css
@plugin "@tailwindcss/typography";
```

- [ ] **Step 4: Build with empty blog directory and verify the index renders the empty state**

```bash
npm run build
```

Expected: build succeeds, `dist/blog/index.html` exists with "No posts yet".

- [ ] **Step 5: Commit**

```bash
git add . && git commit -m "feat: add blog index and post page with typography plugin"
```

---

## Phase 6 — Cloudflare account guardrail

### Task 18: `check-cf-account.mjs` — TDD'd guard script

**Files:**
- Create: `scripts/check-cf-account.mjs`, `scripts/check-cf-account.test.mjs`

- [ ] **Step 1: Write the failing tests**

Create `scripts/check-cf-account.test.mjs`:

```js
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
```

- [ ] **Step 2: Run tests; verify they fail**

```bash
npm test
```

Expected: tests fail with "Cannot find module './check-cf-account.mjs'".

- [ ] **Step 3: Implement the script**

Create `scripts/check-cf-account.mjs`:

```js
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
```

- [ ] **Step 4: Run tests; verify they pass**

```bash
npm test
```

Expected: all check-cf-account tests pass.

- [ ] **Step 5: Wire as a predeploy npm script**

Edit `package.json` `scripts` block:

```json
{
  "scripts": {
    "dev": "astro dev",
    "build": "astro build",
    "preview": "astro preview",
    "check": "astro check",
    "test": "vitest run",
    "test:watch": "vitest",
    "check:cf": "node scripts/check-cf-account.mjs",
    "predeploy": "npm run check:cf && npm run test && npm run build",
    "deploy": "npx wrangler pages deploy dist --project-name=vineclub"
  }
}
```

- [ ] **Step 6: Commit**

```bash
git add .
git commit -m "feat: add Cloudflare account guard script with predeploy hook"
```

---

## Phase 7 — Deployment

### Task 19: GitHub Actions deploy workflow with account guard

**Files:**
- Create: `.github/workflows/deploy.yml`

- [ ] **Step 1: Add the workflow**

Create `.github/workflows/deploy.yml`:

```yaml
name: Deploy to Cloudflare Pages

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]
  workflow_dispatch:

jobs:
  deploy:
    runs-on: ubuntu-latest
    permissions:
      contents: read
      deployments: write
    steps:
      - uses: actions/checkout@v4

      - uses: actions/setup-node@v4
        with:
          node-version-file: .nvmrc
          cache: 'npm'

      - run: npm ci

      - name: Verify Cloudflare account
        env:
          CLOUDFLARE_API_TOKEN: ${{ secrets.CLOUDFLARE_API_TOKEN }}
          CLOUDFLARE_ACCOUNT_ID: ${{ secrets.CLOUDFLARE_ACCOUNT_ID }}
        run: npm run check:cf

      - run: npm test
      - run: npm run build

      - name: Deploy to Cloudflare Pages
        uses: cloudflare/wrangler-action@v3
        with:
          apiToken: ${{ secrets.CLOUDFLARE_API_TOKEN }}
          accountId: ${{ secrets.CLOUDFLARE_ACCOUNT_ID }}
          command: pages deploy dist --project-name=vineclub --branch=${{ github.head_ref || github.ref_name }}
```

- [ ] **Step 2: Document required GitHub secrets**

Create `docs/deployment.md`:

```markdown
# Deployment

## Cloudflare account: must be `joshuarcooper@gmail.com`

The `scripts/check-cf-account.mjs` guard runs:
1. Locally on every `npm run deploy` (via the `predeploy` script).
2. In CI before any `wrangler pages deploy` invocation.

If the active wrangler session is for a different account, both paths abort with a clear message.

## GitHub secrets required

| Secret | How to get it |
|---|---|
| `CLOUDFLARE_API_TOKEN` | Create at https://dash.cloudflare.com/profile/api-tokens **while logged in as `joshuarcooper@gmail.com`**. Use the "Edit Cloudflare Workers" template; scope to the right account. |
| `CLOUDFLARE_ACCOUNT_ID` | Found on the right sidebar of any page in the Cloudflare dashboard for `joshuarcooper@gmail.com`. |

## Cloudflare Pages environment variables

Set under Pages project → Settings → Environment variables (Production):

| Name | Type | Source |
|---|---|---|
| `RESEND_API_KEY` | Encrypted | Resend dashboard → API keys |
| `CONTACT_TO_EMAIL` | Plaintext | The email address that should receive contact-form submissions |
| `TURNSTILE_SECRET_KEY` | Encrypted | Cloudflare Turnstile widget settings |
| `PUBLIC_TURNSTILE_SITE_KEY` | Plaintext | Cloudflare Turnstile widget settings (public site key) |
| `PUBLIC_SYSTEME_FORM_ENDPOINT` | Plaintext | Systeme.io form embed URL |

## Cutover plan (live launch)

1. Build site, attach `staging.inthevineclub.com` for review.
2. Wife reviews end-to-end and signs off.
3. **24h before flip:** lower TTL on existing WordPress DNS records to 5 minutes.
4. Move DNS for `inthevineclub.com` to Cloudflare (or just flip A/CNAME records to Pages).
5. Verify live site renders, forms work, Systeme.io links work.
6. Wait 48h, then cancel WordPress hosting.

Rollback: revert DNS to WordPress host (~5 min propagation with low TTL).
```

- [ ] **Step 3: Commit**

```bash
git add .
git commit -m "ci: add deploy workflow with Cloudflare account guard"
```

---

### Task 20: Final smoke pass + README polish

**Files:**
- Modify: `README.md`

- [ ] **Step 1: Run the full local pipeline**

```bash
npm test && npm run check && npm run build
```

Expected: tests pass, type check clean, build succeeds. If `astro check` complains, fix before continuing.

- [ ] **Step 2: Manually verify every page in `npm run dev`**

```bash
npm run dev
```

Open each in the browser and confirm it renders:
- http://localhost:4321/
- http://localhost:4321/about
- http://localhost:4321/membership
- http://localhost:4321/mastermind
- http://localhost:4321/events  (empty state)
- http://localhost:4321/blog  (empty state)
- http://localhost:4321/contact

Stop the dev server.

- [ ] **Step 3: Expand README with the human-only setup checklist**

Edit `README.md` to add:

```markdown
## Pre-launch checklist (human-only steps)

- [ ] Cloudflare account `joshuarcooper@gmail.com` confirmed; API token + account ID added to GitHub secrets
- [ ] Resend account created; sending domain `inthevineclub.com` verified (DKIM/SPF/Return-Path records added to DNS)
- [ ] `CONTACT_TO_EMAIL` decided and set in Cloudflare Pages env
- [ ] Systeme.io email list created; form endpoint set as `PUBLIC_SYSTEME_FORM_ENDPOINT`
- [ ] Cloudflare Turnstile site key + secret created and configured
- [ ] Hero photo dropped in `public/images/hero.jpg`
- [ ] About / Mastermind `TODO(content)` blocks replaced with real copy
- [ ] DNS cutover plan executed (see `docs/deployment.md`)
```

- [ ] **Step 4: Commit**

```bash
git add .
git commit -m "docs: add pre-launch checklist to README"
```

---

## Self-review (already performed during plan authoring — fixes applied inline)

Spec coverage checked:

| Spec section | Tasks |
|---|---|
| Stack (Astro 5, Tailwind v4, MDX, CF adapter, Resend, Turnstile) | 1, 2, 6, 15 |
| Pages (Home, About, Membership, Mastermind, Contact, Events, Blog) | 7, 8, 9, 10, 11, 13, 17 |
| Visual design (Playfair + Inter, ink/sand palette, layout) | 2, 3, 5, 7 |
| Email signup → Systeme.io | 12 |
| Contact form → /api/contact → Resend + Turnstile | 13, 14, 15, 16 |
| Env var documentation (`.env.example`) | 12, 19 |
| Cloudflare account guard (predeploy + CI) | 18, 19 |
| Deployment + cutover playbook | 19 |
| Failure modes (Resend down, bot floods, wrong CF account) | 13, 15, 18, 19 |
| Human-only setup steps | 20 |

No spec gaps detected. No `TODO`/placeholder steps in the plan itself; all `TODO(content)` markers are intentional copy-replacement placeholders for the user, not unfinished plan steps.
