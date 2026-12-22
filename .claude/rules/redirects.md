---
paths:
  - "src/data/redirects.ts"
  - "astro.redirects.ts"
  - "public/_redirects"
  - "public/redirects.json"
  - "scripts/*redirect*"
  - "src/pages/docs/**"
  - "src/models/tbmq.ts"
  - "src/models/careers.ts"
  - "src/models/upgrade-instructions.ts"
---

# Redirects

Redirects are added in `src/data/redirects.ts`; only dev fallbacks go in `astro.redirects.ts` (last paragraph). Pick the export by the shape of the pattern:

| Export | Use for | Example |
|---|---|---|
| `SINGLE_REDIRECTS` | one `/docs/*` page renamed | `{ oldPath: 'pe/reference/roadmap', target: '/docs/pe/releases/roadmap/' }` |
| `CATCH_ALL_REDIRECTS` | a `/docs/*` prefix renamed 1:1; set `newPrefix` when `entries` is empty | `{ oldPrefix: 'user-guide/rule-engine-2-0/nodes', newPrefix: 'reference/rule-engine/nodes', entries: [] }` |
| `DYNAMIC_REDIRECTS` | splat or `:placeholder` patterns that aren't a prefix rename | `/blog/category/:category/page/* → /blog/?category=:category` |
| `NON_DOCS_REDIRECTS` | everything outside `/docs/*`, plus `/docs/*` file assets: `SINGLE_REDIRECTS` and `CATCH_ALL_REDIRECTS` add a trailing slash, which a file URL must not have | `/iot-use-cases/` → `/use-cases/` |

Then run `pnpm generate:redirects` and `pnpm lint:redirects`, and commit the data together with the regenerated `public/_redirects` and `public/redirects.json`.

For a `CATCH_ALL_REDIRECTS` group with empty `entries`, the generator lists the pages in its `newPrefix` folder. Adding, renaming or removing a page there also needs `pnpm generate:redirects`, or CI fails. If the page never had an old URL, add its slug to `excludeSlugs`. Changing a URL in `src/models/tbmq.ts` or `src/models/careers.ts` needs it too, because `redirects.ts` builds targets from them; the same goes for `getFamilySlug` and the families up to 4.3 in `src/models/upgrade-instructions.ts`.

- Do not edit `public/redirects.json`, or `public/_redirects` below its auto-generated marker: the generator overwrites them.
- Do not add `.astro` pages that only call `Astro.redirect()`. They give a meta refresh instead of a real 301.
- Keep splat and `:placeholder` rules under 100. Cloudflare Pages allows 2,000 static and 100 dynamic rules.

`public/_redirects` gives the real 301s in production, and a matching rule wins even when a file exists at that path. `astro.redirects.ts` makes the old URLs work in `pnpm dev` and `pnpm preview` too, except that `DYNAMIC_REDIRECTS` patterns work there only for the URLs its `devFallbackRedirects` adds. For a prefix rename with empty `entries`, the generator finds only `.mdx` pages, so an old URL of a data-driven page (`src/pages/docs/`) works there only with its own entry in `src/data/redirects.ts` or in `devFallbackRedirects` in `astro.redirects.ts`. `scripts/device-library-redirects.json` is a frozen snapshot for dev only; production uses the `devices-library/*` rules in `src/data/redirects.ts`.
