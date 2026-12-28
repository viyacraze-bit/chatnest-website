# ChatNest website

Marketing website for ChatNest, a WhatsApp CRM by Via IT Services. It is a single static page with a built-in demo of the CRM.

## Files

- `index.html`: the whole website (styles, scripts and demo data inline)
- `logo.svg`: full logo with the "by Via IT Services" tagline
- `logo-mark.svg`: logo mark, also used as the browser tab icon
- `.nojekyll`: tells GitHub Pages to serve the files as they are

## Hosting on GitHub Pages

1. Repository **Settings → Pages**: source **Deploy from a branch**, branch `main`, folder `/ (root)`.
2. Under **Custom domain**, enter your domain and save. GitHub adds a `CNAME` file to the repository.
3. Tick **Enforce HTTPS** once the certificate is ready.

Publishing Pages from a private repository needs a paid GitHub plan (Pro, Team or Enterprise).

## DNS records

Add these at your domain registrar. Replace `example.in` with your domain.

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
