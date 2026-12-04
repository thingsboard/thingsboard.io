import type { AstroIntegration } from 'astro';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createCssPruner, scopeClassesIn } from '../prune-scoped-css';

/**
 * Last build step: removes from every page the scoped CSS of components the page does not render
 * (`config/prune-scoped-css.ts`). `PRUNE_CSS=0` (or `false`, `off`) turns it off.
 */
export function pruneScopedCssIntegration(): AstroIntegration {
	return {
		name: 'prune-scoped-css',
		hooks: {
			'astro:build:done': ({ dir, logger }) => {
				const flag = process.env.PRUNE_CSS?.toLowerCase();
				if (flag === '0' || flag === 'false' || flag === 'off') {
					logger.info(`skipped (PRUNE_CSS=${process.env.PRUNE_CSS})`);
					return;
				}
				const outDir = fileURLToPath(dir);
				// A page may get markup at runtime from a script or a data file, so classes named there stay everywhere.
				const scriptClasses = new Set<string>();
				for (const file of walk(outDir, /\.(m?js|json)$/)) {
					for (const name of scopeClassesIn(readFileSync(file, 'utf8'))) scriptClasses.add(name);
				}

				if (scriptClasses.size > 0) {
					logger.info(`kept on every page, named in a script or data file: ${[...scriptClasses].join(', ')}`);
				}

				const prune = createCssPruner(scriptClasses);
				let pages = 0;
				let removed = 0;
				for (const file of walk(outDir, /\.html$/)) {
					const result = prune(readFileSync(file, 'utf8'));
					if (result.removedBytes === 0) continue;
					writeFileSync(file, result.html);
					pages++;
					removed += result.removedBytes;
				}
				const perPage = pages ? Math.round(removed / pages / 1024) : 0;
				logger.info(`removed unused component CSS from ${pages} pages, ${perPage} KB a page on average`);
			},
		},
	};
}

function* walk(dir: string, match: RegExp): Generator<string> {
	for (const entry of readdirSync(dir, { withFileTypes: true })) {
		const path = join(dir, entry.name);
		if (entry.isDirectory()) yield* walk(path, match);
		else if (match.test(entry.name)) yield path;
	}
}
