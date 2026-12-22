---
paths:
  - "config/plugins/**"
  - "src/util/markdown-processor.ts"
  - "astro.config.ts"
---

# Markdown pipeline

Content is compiled by **Sätteri** (`markdown.processor` in `astro.config.ts`), Astro 7's Rust Markdown/MDX compiler. It runs neither remark nor rehype plugins, so `rehype-*` / `remark-*` packages cannot be added to this pipeline at all; smart punctuation and heading ids are built-in `features`. Our visitors are `config/plugins/satteri-*.ts` — read the header of `satteri-tasklist-enhancer.ts` before writing another, the visitor API differs from remark/rehype in ways that each cost a build to find.

The one exception is `src/util/markdown-processor.ts`, which still uses `@astrojs/markdown-remark` for **externally-sourced** Markdown (IoT Hub readmes), which `IotHubMarkdown.astro` renders during the build. Rehype plugins are fine there.
