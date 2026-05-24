# Vine Club — Static Site Rewrite (Design)

**Date:** 2026-05-24
**Status:** Draft — awaiting user review
**Owner:** Josh Cooper (josh.r.cooper@gmail.com)

## Goals

Rewrite https://www.inthevineclub.com/ (currently WordPress) as a self-managed static site. Drivers, in priority order:

1. **Low cost** — minimal/zero hosting fees vs. current WordPress + plugin spend.
2. **Easy to maintain** — Josh edits content in the codebase; no fighting a WP admin UI.
3. **Code ownership** — a real version-controlled codebase, not a theme + plugins.

Not a redesign — the visual look-and-feel of the current site is preserved.

## Non-goals

- Building auth, payments, or a membership portal on this site. Systeme.io already handles that and continues to.
- Building an event registration system. Events link out for signup.
- Building a CMS or admin UI. Josh edits Markdown/MDX directly.
- Migrating historical WordPress posts (there's no existing blog content worth porting).
- A native mobile app or PWA installability.

## Stack

| Layer | Choice | Reason |
|---|---|---|
| Site generator | **Astro** | Ships zero JS by default, fast, MDX support for blog, components, low learning curve. |
| Styling | **Tailwind CSS** | Fast iteration, no separate CSS files to manage, mature with Astro. |
| Blog content | **Astro content collections** (Markdown / MDX) | Schema-validated, build-time errors on bad frontmatter. |
| Hosting | **Cloudflare Pages** | $0/month, global edge, integrates with Pages Functions for the contact form. |
| Server functions | **Cloudflare Pages Functions** (one endpoint: `/api/contact`) | Free, no Vercel/Lambda dependency. |
| Transactional email | **Resend** (free tier, 3k emails/mo) | Simple API, good DKIM/SPF setup flow. |
| Bot protection | **Cloudflare Turnstile** | Free, invisible most of the time, native to the Cloudflare stack. |
| DNS | **Cloudflare DNS** (recommended) | Free, fastest cutover, integrated with Pages. |
| Email signup | Posts directly to **Systeme.io** webhook from the client | No server code; reuses the tool already paying for itself. |

## Pages

Final list (Services intentionally dropped — current `/services` and `/services-2` on WordPress are leftover Elementor template debris):

- `/` — Home (hero, intro, membership section, mastermind section, email signup)
- `/about` — Founder / community background
- `/membership` — Vine Club membership details + outbound link to Systeme.io
- `/mastermind` — The Vine Masters cohort details + outbound link
- `/contact` — Contact form (also rendered inline at the bottom of Home and Membership)
- `/events` — Stub today; renders from `src/content/events/*.md` once events are added
- `/blog` — Post index
- `/blog/[slug]` — Post page

## Architecture

```
vineclub/
├── astro.config.mjs
├── tailwind.config.js
├── package.json
├── public/
│   ├── favicon.svg
│   └── images/                  # photography, logo
├── src/
│   ├── layouts/
│   │   └── BaseLayout.astro     # nav, footer, <head>, font loading
│   ├── components/
│   │   ├── Nav.astro
│   │   ├── Footer.astro
│   │   ├── EmailSignup.astro    # posts to Systeme.io
│   │   ├── ContactForm.astro    # posts to /api/contact
│   │   ├── CTAButton.astro
│   │   └── EventCard.astro
│   ├── pages/
│   │   ├── index.astro
│   │   ├── about.astro
│   │   ├── membership.astro
│   │   ├── mastermind.astro
│   │   ├── contact.astro
│   │   ├── events.astro
│   │   ├── blog/
│   │   │   ├── index.astro
│   │   │   └── [slug].astro
│   │   └── api/
│   │       └── contact.ts       # Cloudflare Pages Function
│   ├── content/
│   │   ├── config.ts            # collection schemas
│   │   ├── blog/                # .md/.mdx
│   │   └── events/              # .md per event
│   └── styles/
│       └── globals.css
└── scripts/
    └── check-cf-account.sh      # pre-deploy guard, see "Deployment guardrails"
```

Astro ships zero JS by default. JS only loads on pages with forms: the contact form's submit handler, the email signup submit handler, and the Cloudflare Turnstile widget on `/contact`.

## Visual design

Faithful to the current site.

**Typography**
- Headlines / italic accents: **Playfair Display** (Google Font; same as the live site).
- Body, nav, buttons: **Inter** (Google Font; close match to the WP theme default sans-serif).

**Colors**
- Ink `#181818` — text, buttons, borders.
- Canvas `#FFFFFF` — page background.
- Warm sand `#C9B89A` — optional accent, pulled from current site imagery.
- Quiet gray `#888888` — eyebrow labels, captions, meta text.

**Layout principles**
- Generous whitespace, editorial feel.
- Hero: 2-column (text left, photo right) on desktop, stacked on mobile.
- Italic Playfair Display for emotional emphasis ("_grow together_", "_lighter_", "_clearer_").
- Buttons: rectangular, uppercase, 0.2em letter-spacing — primary is filled `#181818`, secondary is outlined.

A visual mockup of the homepage hero + typography/color boards was reviewed and approved during brainstorming.

## Forms & integrations

### Email signup (homepage hero + footer)

- Inline component, three fields: first name, last name, email.
- Submits via fetch directly to Systeme.io's contact-creation endpoint (form action URL / API key obtained from Systeme.io and stored as a Cloudflare Pages env var, not in the repo).
- Success state: "You're in. Watch your inbox." rendered inline.
- Failure state: friendly inline error with a `mailto:` fallback.
- No data persists on our side.

### Contact form (`/contact` + inline blocks on Home and Membership)

Fields:
- Name (required)
- Email (required, format-validated)
- Phone (optional)
- Interest: Membership / Mastermind / Events / General (select, default General)
- Message (required, max 5000 chars)

Submit flow:
1. Client POSTs to `/api/contact`.
2. Cloudflare Pages Function validates: required fields present, email format, length caps, honeypot field empty.
3. Verifies Cloudflare Turnstile token via Turnstile's siteverify endpoint.
4. Sends email via Resend to `CONTACT_TO_EMAIL`, with `Reply-To` set to the submitter's address.
5. Returns 200 on success, 400 on validation failure, 502 on Resend failure.
6. Client renders success state, or inline error with `mailto:` fallback.

### Environment variables (Cloudflare Pages, encrypted)

| Name | Purpose |
|---|---|
| `RESEND_API_KEY` | Sending contact-form email |
| `CONTACT_TO_EMAIL` | Inbox that receives contact submissions |
| `TURNSTILE_SECRET_KEY` | Server-side Turnstile verification |
| `PUBLIC_TURNSTILE_SITE_KEY` | Client-side Turnstile widget (public) |
| `PUBLIC_SYSTEME_FORM_ENDPOINT` | Systeme.io email signup endpoint (public — exposed in client JS, which is fine because it's a write-only public submission URL) |

A `.env.example` lists names only.

## Deployment

### Repo & build
- Private GitHub repository under `josh.r.cooper@gmail.com`.
- Cloudflare Pages connected to the repo. Push to `main` triggers build (`npm run build`) and deploy in ~30–60s.
- PR branches get preview URLs at `<branch>.vineclub.pages.dev`.

### Domain & cutover
- DNS managed on **Cloudflare** (recommended) — transferring nameservers from the current registrar.
- Cutover plan (planned downtime: zero; rollback window: ~5 min):
  1. Build site, attach `staging.inthevineclub.com` for review.
  2. Wife reviews staging end-to-end and signs off.
  3. 24h before flip: lower TTL on existing WordPress DNS records to 5 min.
  4. Flip `inthevineclub.com` A/CNAME to Cloudflare Pages.
  5. Verify live site renders, forms work, Systeme.io links work.
  6. Wait 48h, then cancel WordPress hosting.
- Rollback: revert DNS to WordPress host; 5-min propagation.

### Deployment guardrails — Cloudflare account check

**Hard requirement:** the Cloudflare account this site deploys to MUST be `joshuarcooper@gmail.com`. Josh has multiple Google identities; the Cloudflare tenant for `inthevineclub.com` is specifically `joshuarcooper@gmail.com`. Deploying under the wrong identity would create an orphaned project on the wrong tenant.

Implementation:
- `scripts/check-cf-account.sh` — runs `npx wrangler whoami`, asserts the email matches `joshuarcooper@gmail.com`, exits non-zero with a clear error if not.
- Wired as the npm `predeploy` script, so any `npm run deploy` invocation runs the check first.
- For the GitHub-triggered Pages build, the deploying identity is determined by the Cloudflare API token's owning account — the token in the GitHub repo settings must belong to `joshuarcooper@gmail.com`. The plan will include a verification step before adding the token.
- For local-machine manual deploys via Wrangler: the same `predeploy` script blocks the deploy if the Wrangler login session is not under that account.

## Failure modes covered

| Failure | Behavior |
|---|---|
| Resend API down | `/api/contact` returns 502; form shows error + `mailto:` fallback. |
| Bot floods contact form | Turnstile blocks before the function runs; Resend quota preserved. |
| Systeme.io webhook URL/key changes | Email signup shows inline "try again" message instead of fake success. |
| User clicks deploy under wrong CF account | `predeploy` script aborts with explicit error referencing this spec. |
| DNS cutover causes downtime | Low TTL set 24h ahead; rollback flips DNS back in ~5 min. |
| Build fails on bad blog frontmatter | Astro content collection schema rejects at build time, surfaces in CI before deploy. |

## Not building (YAGNI)

- Database (no contacts stored; Resend + Systeme.io are the system of record).
- Admin dashboard.
- User auth / login on the site.
- Stripe / payment integration on the site.
- Event-registration form on the site.
- Custom rate limiting (Cloudflare's default protections are enough at this traffic).
- Multi-language support.
- A/B testing infra.

## Human-only setup steps

These can't be done in code and need to happen before/during launch:

1. Confirm/transfer DNS for `inthevineclub.com` to Cloudflare under `joshuarcooper@gmail.com`.
2. Create Resend account, verify sending domain (DKIM/SPF/Return-Path records).
3. Confirm contact-form destination email.
4. Set up Systeme.io email list and capture the form endpoint / API key.
5. Add Cloudflare API token (scoped to Pages) to GitHub repo secrets — token must be from `joshuarcooper@gmail.com` account.
6. Wife reviews staging site and signs off before DNS cutover.

## Open questions resolved during brainstorming

- **Content editor:** Josh in code (no CMS).
- **Email provider:** Systeme.io (one tool, no extra subscription).
- **Membership/payments on site:** No — external on Systeme.io.
- **Events registration on site:** No — events listed, register links out.
- **Services page:** Dropped from v1.
- **Visual direction:** Faithful copy of current look (Playfair Display + Inter, near-black on white).

## Next step

Hand off to `writing-plans` to produce a step-by-step implementation plan covering: repo scaffold → base layout + nav/footer → each page → blog/events collections → forms + `/api/contact` → CF account check script → DNS cutover playbook.
