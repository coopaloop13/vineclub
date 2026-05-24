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

## Pre-launch checklist (human-only steps)

- [ ] Cloudflare account `joshuarcooper@gmail.com` confirmed; API token + account ID added to GitHub secrets
- [ ] Resend account created; sending domain `inthevineclub.com` verified (DKIM/SPF/Return-Path records added to DNS)
- [ ] `CONTACT_TO_EMAIL` decided and set in Cloudflare Pages env
- [ ] Systeme.io email list created; form endpoint set as `PUBLIC_SYSTEME_FORM_ENDPOINT`
- [ ] Cloudflare Turnstile site key + secret created and configured
- [ ] Hero photo dropped in `public/images/hero.jpg`
- [ ] About / Mastermind `TODO(content)` blocks replaced with real copy
- [ ] DNS cutover plan executed (see `docs/deployment.md`)
