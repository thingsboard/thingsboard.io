import type { AstroIntegration } from 'astro';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createCssPruner, scopeClassesIn } from '../prune-scoped-css.ts';

/**
 * Last build step: removes from every page the scoped CSS of components the page does not render
 * (`config/prune-scoped-css.ts`). `PRUNE_CSS=0` (or `false`, `off`) turns it off.
 */
export function pruneScopedCssIntegration(): AstroIntegration {
	return {
		name: 'prune-scoped-css',
		hooks: {
			'astro:build:done': ({ dir, logger }) => {
				if (isSwitchedOff(process.env.PRUNE_CSS)) {
					logger.info(`skipped (PRUNE_CSS=${process.env.PRUNE_CSS})`);
					return;
				}
				const { pages, removedBytes, keptClasses } = pruneBuiltPages(fileURLToPath(dir));
				if (keptClasses.length > 0) {
					logger.info(`kept on every page, named in a script or data file: ${keptClasses.join(', ')}`);
				}
				const perPage = pages ? Math.round(removedBytes / pages / 1024) : 0;
				logger.info(`removed unused component CSS from ${pages} pages, ${perPage} KB a page on average`);
			},
		},
	};
}

export function isSwitchedOff(flag: string | undefined): boolean {
	return ['0', 'false', 'off'].includes(flag?.toLowerCase() ?? '');
}

/** Prunes every `.html` file under `outDir` in place. */
export function pruneBuiltPages(outDir: string): { pages: number; removedBytes: number; keptClasses: string[] } {
	// A page may get markup at runtime from a script or a data file, so classes named there stay everywhere.
	const scriptClasses = new Set<string>();
	for (const file of walk(outDir, /\.(m?js|json)$/)) {
		for (const name of scopeClassesIn(readFileSync(file, 'utf8'))) scriptClasses.add(name);
	}

	const prune = createCssPruner(scriptClasses);
	let pages = 0;
	let removedBytes = 0;
	for (const file of walk(outDir, /\.html$/)) {
		const result = prune(readFileSync(file, 'utf8'));
		if (result.removedBytes === 0) continue;
		writeFileSync(file, result.html);
		pages++;
		removedBytes += result.removedBytes;
	}
	return { pages, removedBytes, keptClasses: [...scriptClasses].sort() };
}

function* walk(dir: string, match: RegExp): Generator<string> {
	for (const entry of readdirSync(dir, { withFileTypes: true })) {
		const path = join(dir, entry.name);
		if (entry.isDirectory()) yield* walk(path, match);
		else if (match.test(entry.name)) yield path;
	}
}
