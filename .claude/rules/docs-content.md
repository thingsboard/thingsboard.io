---
paths:
  - "src/content/docs/**/*.mdx"
  - "src/content/_includes/**/*.mdx"
  - "src/components/upgrade-instructions/**"
  - "src/components/InstallationDocSteps/**"
  - "astro.sidebar.ts"
---

# Docs content

These rules are for new and changed text. Older pages break some of them; do not convert those unless asked.

Text that several products share goes in an include, with one stub page per product that passes `product`. A page for one product can hold its text itself.

```
src/content/_includes/docs/{path}/{page}.mdx   ← the text, shared
src/content/docs/docs/{path}/{page}.mdx        ← CE stub (Products.CE)
src/content/docs/docs/pe/{path}/{page}.mdx     ← PE stub (Products.PE)
```

- **Text for some products only:** wrap it in `<ShowFor product={props.product} show={[Products.PE]}>…</ShowFor>` and write normal Markdown inside. A JSX `{condition && (…)}` expression turns Markdown parsing off, so lists, tables, code fences and `<Steps>` break or need hand-written HTML there.
- **Headings inside such a block** use `<ConditionalHeading … showFor="…">`, not `##`: the table of contents reads its attributes.
- **Links to other docs pages** use `<DocLink>`, not a bare Markdown link: it builds the URL from the product, so the link stays right in shared text and when a prefix changes.
- **Current ThingsBoard product versions** in image tags, download URLs and code blocks come from `@data/versions` (upgrade steps use the version lists in `src/models/`), never typed by hand. Read its comments to pick the right constant: CE and PE are on different branches, and `PE_BRANCH` and `PE_COMPOSE_BRANCH` name different repositories' branches.
- **Edge PE** image, tag, package and Docker Compose values come from `@models/edge-naming`, because the names change at `EDGE_NEUTRAL_NAMES_FROM_VER`.
- **Code blocks** take the options `maxLines`, `collapsible`, `wrap` and `download='file.ext'`, added by `config/plugins/expressive-code-max-lines.mjs`.
- **A new page** also needs an entry in `astro.sidebar.ts`. `guideItems()` and `installationItems()` there build both the CE and PE lists, so put a PE-only page behind their `isPE` check.
- Frontmatter schemas are in `src/content.config.ts`. The `edit-doc` skill lists the components for docs pages and their props.
