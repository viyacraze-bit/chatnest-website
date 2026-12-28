# ChatNest website

Marketing website for ChatNest, a WhatsApp CRM by Via IT Services. It is a single static page with a built-in demo of the CRM.

Live address: https://www.viacraze.in

## Files

- `index.html`: the whole website (styles, scripts and demo data inline)
- `logo.svg`: full logo with the "by Via IT Services" tagline
- `logo-mark.svg`: logo mark, also used as the browser tab icon
- `.nojekyll`: tells GitHub Pages to serve the files as they are
- `CNAME`: the custom domain, `www.viacraze.in`, for GitHub Pages

## Hosting on Cloudflare Pages (recommended)

The domain `viacraze.in` is managed in Cloudflare, and Cloudflare Pages can deploy from a private repository at no cost.

1. Cloudflare dashboard → **Workers & Pages → Create → Pages → Connect to Git**, and choose this repository.
2. Framework preset **None**, build command empty, build output directory `/`. Save and deploy.
3. In the project, **Custom domains → Set up a custom domain**: add `www.viacraze.in`, then `viacraze.in`. Cloudflare creates the DNS records and the certificate.
4. To send `viacraze.in` to `www.viacraze.in`, add a redirect rule under **Rules → Redirect Rules**: when hostname equals `viacraze.in`, redirect (301) to `https://www.viacraze.in` and keep the path.

Every push to `main` redeploys the site.

## Hosting on GitHub Pages

1. Repository **Settings → Pages**: source **Deploy from a branch**, branch `main`, folder `/ (root)`.
2. Under **Custom domain**, enter your domain and save. GitHub adds a `CNAME` file to the repository.
3. Tick **Enforce HTTPS** once the certificate is ready.

Publishing Pages from a private repository needs a paid GitHub plan (Pro, Team or Enterprise).

## DNS records

Add these in Cloudflare **DNS → Records** for `viacraze.in`, each set to **DNS only** (grey cloud). Only needed for GitHub Pages; Cloudflare Pages adds its own.

| Type | Name | Value |
|---|---|---|
| A | `@` | `185.199.108.153` |
| A | `@` | `185.199.109.153` |
| A | `@` | `185.199.110.153` |
| A | `@` | `185.199.111.153` |
| AAAA | `@` | `2606:50c0:8000::153` |
| AAAA | `@` | `2606:50c0:8001::153` |
| AAAA | `@` | `2606:50c0:8002::153` |
| AAAA | `@` | `2606:50c0:8003::153` |
| CNAME | `www` | `viyacraze-bit.github.io` |
| TXT | `_github-pages-challenge-viyacraze-bit` | the code from GitHub, see below |

To get the TXT code, verify the domain in your GitHub **profile Settings → Pages → Add a domain**. Verifying stops anyone else from using your domain on GitHub Pages.

DNS changes can take up to 24 hours to spread.
