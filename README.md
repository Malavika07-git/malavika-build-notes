# Build Notes by Malavika M Pillai

A public technical blog with a community ideas board, a News & Markets desk, and an Exams & Colleges directory.

**Live site:** https://malavika-build-notes.statelytoast16.chatgpt.site

## What’s in this repository

- `web/`: seven pages, their styling, browser scripts, graphics, study guides, and search metadata.
- `worker/`: the HTTP app for pages, ideas, participation stats, headlines, and gold prices.
- `drizzle/`: SQL migrations for Cloudflare D1.
- `scripts/`: repeatable builds and automated SQLite-backed tests.

This is a source copy, not a copy of the production database, deployment credentials, or search-engine ownership proof. Pushing this repository does not update the live website.

## Build and test

Use Node.js 24 or later. No package installation is needed to build or test:

```sh
npm test
```

For a full local preview, run the following from the repository root. These commands use a local database only and download the Wrangler CLI if it is not installed:

```sh
npm run build
npx wrangler d1 execute build-notes-local --local --file drizzle/0000_ideas.sql
npx wrangler d1 execute build-notes-local --local --file drizzle/0001_news_cache.sql
npx wrangler dev
```

Open the address printed by Wrangler. News and market quotes require an internet connection to their source feeds.

A static GitHub Pages deployment does not run the Worker or its D1 database. To deploy the complete site on another host, provision a database and runtime, set your domain in `scripts/seo.mjs`, then regenerate the SEO files and adjust domain references in the tests. The all-zero database ID in `wrangler.toml` is for local development only.
