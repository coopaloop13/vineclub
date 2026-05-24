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
