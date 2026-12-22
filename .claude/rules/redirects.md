---
paths:
  - "src/data/redirects.ts"
  - "astro.redirects.ts"
  - "public/_redirects"
  - "public/redirects.json"
  - "scripts/*redirect*"
  - "src/pages/docs/**"
---

# Redirects

`src/data/redirects.ts` is the only place to edit. Pick the export by the shape of the pattern:

| Export | Use for | Example |
|---|---|---|
| `SINGLE_REDIRECTS` | one `/docs/*` page renamed | `{ oldPath: 'pe/reference/roadmap', target: '/docs/pe/releases/roadmap/' }` |
| `CATCH_ALL_REDIRECTS` | a `/docs/*` prefix renamed 1:1; set `newPrefix` when `entries` is empty | `{ oldPrefix: 'user-guide/rule-engine-2-0/nodes', newPrefix: 'reference/rule-engine/nodes', entries: [] }` |
| `DYNAMIC_REDIRECTS` | splat or `:placeholder` patterns that aren't a prefix rename | `/blog/category/:category/page/* → /blog/?category=:category` |
| `NON_DOCS_REDIRECTS` | everything outside `/docs/*`, plus `/docs/*` file assets: the other exports add a trailing slash, which a file URL must not have | `/iot-use-cases/` → `/use-cases/` |

Then run `pnpm generate:redirects` and `pnpm lint:redirects`, and commit the data together with the regenerated `public/_redirects` and `public/redirects.json`.

- Do not edit `public/redirects.json`, or `public/_redirects` below its auto-generated marker: the generator overwrites them.
- Do not add `.astro` pages that only call `Astro.redirect()`. They give a meta refresh instead of a real 301.
- Keep splat and `:placeholder` rules under 100. Cloudflare Pages allows 2,000 static and 100 dynamic rules.

`public/_redirects` gives the real 301s in production, and a matching rule wins even when a file exists at that path. `astro.redirects.ts` makes the old URLs work in `pnpm dev` and `pnpm preview` too, except that for `DYNAMIC_REDIRECTS` patterns only the URLs listed by hand in its `devFallbackRedirects` work there. `scripts/device-library-redirects.json` is a frozen snapshot for dev only; production uses the `devices-library/*` rules in `src/data/redirects.ts`.
