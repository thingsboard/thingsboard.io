---
paths:
  - "src/components/**/*.{astro,scss}"
  - "src/layouts/**"
  - "src/pages/**/*.astro"
  - "src/styles/**"
  - "scripts/lint-css-weight.ts"
---

# Component styles

**Outside docs pages** (landing, use-case, case-study, standalone pages), take font values in new styles from the mixins in `src/styles/_variables.scss`, not hardcoded ones. Many older styles hardcode them; leave those unless asked. Take colors that change with the theme from CSS custom properties (`var(--color-*)`), not SCSS variables, which are fixed at compile time. The `typography` skill has the full reference.

**New comparison tables** use `DataTable` (`UseCase/ComparisonTable.astro` has its own table). The caller's `<style>` must be `is:global`, nested under the caller's own class: scoped rules cannot match the shell `DataTable` renders. `DataTableValue` writes a cell's value as text, and an empty value fails the build.

**Styles of docs-only components:** the Starlight overrides are shared by docs and `BaseLayout` pages, so a `<style>` in a component only docs pages render (version switcher, feedback form, docs banner, docs footer, sidebar, page sidebar, mobile table of contents) would ship on every marketing page too. Those components keep their styles in a sibling `.scss`, listed in `src/components/starlight/docs-only.scss`, which `starlight/Head.astro` inlines on non-`BaseLayout` pages. Such a file is not scoped, and nothing checks what its selectors match: the last part of every selector, the element it styles, is a class or element that only this component uses, or is limited to one with `:where(…)`, as in `.unit:where(.tutorial-nav *)`; any context, such as `[data-theme='dark']` or `[aria-selected='true']`, may come before it. Add the component to `DOCS_ONLY` in `scripts/lint-css-weight.ts`. A component's print rules go in one `@media print` block at the end of its own `.scss`; `src/styles/_print.scss`, which `Head.astro` links with `media="print"`, holds page-level print rules only.

**Styles loaded where rendered:** a component that only some pages render (docs hero, tutorial tracker and pagination, IoT Hub listing link, detail gallery, rule nodes) also keeps its styles in a sibling unscoped `.scss`. Either `starlight/Head.astro` inlines it on the pages that have the component (`entry.data.hero`, `entry.data.type === 'tutorial'`), or the component writes it itself with `<style is:inline set:html={css} />` next to its markup. The selector rule above holds for these sheets too. Keep that `<style>` out of `.sl-markdown-content` and out of `<template>`, and add the sheet to `WHERE_RENDERED` in `scripts/lint-css-weight.ts`, with a `uses` selector for each component sheet it `@use`s. Do not write a sheet once per page from a component that `<ShowFor>` may render and discard.

**Copied Starlight styles:** `IotHub/IotHubMarkdown.astro` carries a hand copy of Starlight's `LinkButton` styles, because importing the component put its styles on every page. Compare the copy with `user-components/LinkButton.astro` when updating Starlight.

`pnpm lint:css` (needs a build) fails when a page type goes over its inline-CSS budget (`BUDGETS` in `scripts/lint-css-weight.ts`), when IoT Hub item styles are on a page outside `/iot-hub/` (`SECTION_ONLY`), when docs-only styles are on a page off the docs shell, when a page renders a docs-only component without its styles (`DOCS_ONLY`), or when the styles of a component listed in `WHERE_RENDERED` are on a page that does not render it, or missing from one that does. Before all that it compares both lists with the sources, and fails on a sheet in `docs-only.scss`, a `.scss?inline` import or a component `@use` inside one that is not listed.
