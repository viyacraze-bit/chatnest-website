# ChatNest website

Marketing website for ChatNest, a WhatsApp CRM by VIYA IT Services. It is a single static page with a built-in demo of the CRM.

Live address: https://chatnest.viyacraze.in

## Files

- `index.html`: the whole website (styles, scripts and demo data inline)
- `logo.svg`: full logo with the "by VIYA IT Services" tagline
- `logo-mark.svg`: logo mark, also used as the browser tab icon
- `.nojekyll`: tells GitHub Pages to serve the files as they are
- `CNAME`: the custom domain, `chatnest.viyacraze.in`, for GitHub Pages

## Hosting on Cloudflare Pages (recommended)

The domain `viyacraze.in` is managed in Cloudflare. Its root and `www` already serve the VIYACRAZE site, so ChatNest uses the `chatnest` subdomain, and Cloudflare Pages can deploy from a private repository at no cost.

1. Cloudflare dashboard → **Workers & Pages → Create → Pages → Connect to Git**, and choose this repository.
2. Framework preset **None**, build command empty, build output directory `/`. Save and deploy.
3. In the project, **Custom domains → Set up a custom domain**: add `chatnest.viyacraze.in`. Cloudflare creates the DNS record and the certificate. Do not add `viyacraze.in` or `www.viyacraze.in`: they belong to the other site.

Every push to `main` redeploys the site.

## Hosting on GitHub Pages (alternative)

Needs a paid GitHub plan for a private repository.

1. Repository **Settings → Pages**: deploy from branch `main`, folder `/ (root)`. Custom domain `chatnest.viyacraze.in`, then tick **Enforce HTTPS**.
2. In Cloudflare **DNS → Records** for `viyacraze.in`, add a **CNAME** record: name `chatnest`, target `viyacraze-bit.github.io`, **DNS only** (grey cloud).
3. Optional: verify the domain in your GitHub **profile Settings → Pages**, which gives a TXT record to add in Cloudflare.

DNS changes can take up to 24 hours to spread.
