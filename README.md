# Endurance Lab 360 — Jekyll site concept (DE/EN)

An independent bilingual editorial site for endurance sport, gear, training analytics, AI and a personal journal. Intended domain: endurancelab360.de (not connected by this project).

## Run locally with Jekyll

Prerequisites: Ruby and Bundler.

```bash
bundle install
bundle exec jekyll serve
```

Open http://localhost:4000/ for German, /en/ for English. For deployment, configure `url` and `baseurl` in `_config.yml`, then run `bundle exec jekyll build`. The output is `dist/`. The Jekyll source consists of real front matter, Liquid layout and static assets; the browser preview is built with `python3 build_preview.py` as a fallback because Ruby/Jekyll was not installed in the preview environment. This renderer is not a general Jekyll replacement.

## Edit

- `index.html`: German content; `en/index.html`: English content.
- `_layouts/default.html`: shared layout, metadata and styles.
- `assets/style.css`: visual design; `assets/app.js`: mobile navigation, two calculators, category filter, prompt copying and affiliate rendering.
- `assets/data/partners.json`: multiple providers per category. Candidates are disabled by default.

## Affiliate links

Once a partner has approved the relevant site and you have obtained an authorized affiliate URL, edit the corresponding row:
```json
{"name":"Decathlon","enabled":false,"url":""}
```
Change `enabled` to true and paste the official HTTPS tracking URL into `url`. Never insert secret API credentials here (this file is public). Add further rows to any category; links are automatically marked as advertising in each language, with a nearby commission notice and sponsored/nofollow attributes. Check each program's terms, including any exclusivity clauses, allowed countries, permitted creative assets and link usage. For landing pages or articles containing broader promotional content, add the appropriate upfront disclosure as well. This project does not independently confirm advertiser admission or commissions.

## Before going public

Replace the legal/privacy placeholders; confirm domain registration and hosting; verify partner terms; add genuine articles and personal journey entries; check privacy and advertising obligations. No active tracked links, product prices, confirmed partnerships or personal performance claims are represented in this concept. The hero and discipline images are AI-generated illustrations, not photos of the owner.
