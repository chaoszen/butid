# Butid

Many Models, But One ID.

English pre-launch website. No live API, signup or billing is implemented yet.

## Local preview

`python3 -m http.server 8080 --directory public`

## Cloudflare

Deploy with Workers Static Assets using `npx wrangler deploy` after authenticating, or connect this repository in Workers Builds with the same deploy command. Attach butid.com as a custom domain in Cloudflare after deployment. No secrets or custom domain binding are committed.

Alternatively, Cloudflare Pages can serve `public` with no build step (output directory `public`).
