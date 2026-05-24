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
