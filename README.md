# CP Software Engineering website

Live at https://cpeterson27.github.io/cp-software-engineering/ (GitHub Pages, served from the `main` branch root). Costs $0 to run.

## How to change things

Everything that changes over time lives in `data/`:

| File | What it holds |
|---|---|
| `data/site.json` | Company name, email, free-call link, social links (`show: false` hides one) |
| `data/products.json` | Product catalog. `status` is `available` or `in-development` |
| `data/services.json` | Services and the "how a project works" steps |
| `data/resources.json` | Digital products (Gumroad, etc.) |
| `data/work.json` | Selected work on the About page |

After editing, rebuild and push:

```sh
node src/build.mjs      # writes the HTML pages, sitemap.xml and robots.txt
git add -A && git commit -m "Update site" && git push
```

No dependencies to install. Page templates are in `src/build.mjs`, styles in `assets/css/main.css`, behaviour in `assets/js/main.js`.

## Rules

- Only list products as `available` when people can actually get them.
- Only add links that are verified and live.
- Never put API keys or passwords in this repo: it is public.

## Contact form

The inquiry form opens the visitor's own email app with their message filled in. Nothing is sent to or stored on this site, so there is no server, no account and no key to protect. If inquiries grow, a form service (for example Formspree's free tier) can be added later by changing the form's `action`.

## Link preview images

`assets/og/*.png` are rendered from `src/og/og.html` with headless Chrome at 1200×630.

## Later: private admin dashboard

The site is data-driven on purpose. A future private dashboard (products, inquiries, orders, subscriptions, analytics, content scheduling, expenses) can write to these same JSON files, or to a database that this build reads, and then trigger the build. Nothing like that runs yet, by design: the public site stays static and free to host.

## Old URLs kept

- `/stockhaven/` and `/stockhaven/privacy.html` (the privacy URL is registered with Shopify; do not move it)
- `/restockly/` forwards to `/stockhaven/`
