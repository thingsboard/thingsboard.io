---
paths:
  - "src/components/**/*.astro"
  - "src/layouts/**"
  - "src/pages/**/*.astro"
  - "src/data/menu-featured.ts"
  - "src/scripts/pricing/**"
  - "src/util/{button-id,click-source}.ts"
  - "scripts/lint-buttons.ts"
---

# Tracked buttons

The site reports the page and the button behind each sign-up and contact request (`src/util/click-source.ts`), so a button that leads to Cloud sign-up or sign-in, the License Portal, or Contact us (a link or a popup opener) needs a name that does not depend on its text.

A button gets its ID, in this order, from `data-tb-button` on itself, from its `id` when it has the class `gtm_button`, or from `data-tb-block` on the block around it plus what the button does (`hero-signup`, `hero-contact`). Name a new block with `data-tb-block`; when one block has two buttons that do the same thing, give each a `data-tb-button`. Links inside a sentence, and links in docs pages and blog posts, keep an automatic `text.…` name unless they sit in a named block.

A contact form with the tracking fields needs an `id` or a named block, different for each form on a page.

`pnpm lint:buttons` (needs a build) checks this; `--list` prints every page's buttons as CSV. It only sees buttons in the built HTML: when a script writes a button into the page later (the pricing calculators), put `data-tb-block` on the element it is written into.
