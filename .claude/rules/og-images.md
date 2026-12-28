---
paths:
  - "src/pages/open-graph/**"
  - "src/util/ogContext.ts"
  - "src/util/getOgImageUrl.ts"
---

# OG images

Each content collection has a static endpoint here that renders its 1200×630 cards at build time with Satori and Resvg. `_shared/endpoint.ts` builds every endpoint, and `_shared/Card.tsx` picks between the docs card and the logo card.

- Cards are cached in `node_modules/.og-cache/` by content hash. After changing the template, fonts or rendering, raise `TEMPLATE_VERSION` in `_shared/og-cache.ts`, or old cards stay.
- `SKIP_OG=true` (set by `pnpm build:fast`) returns the fallback image for every card, so check card changes with a build that does not set it.
- A new marketing landing gets its own card only when `MARKETING_ALLOWLIST` in `src/util/ogContext.ts` covers its pathname, by name or by a `/*` entry. Set its title and eyebrow in `_shared/marketing-meta.ts`, or they are made from the URL. A page without its own card uses its nearest parent page's card, and `/thingsboard-og.png` if there is none.
- The bundled fonts cover Latin, Cyrillic, Greek, Vietnamese and arrows. CJK, Arabic and Hebrew render as empty boxes.
- `_shared/jsx-runtime.ts` is a small JSX shim for Satori; there is no React here.
