import type { AstroIntegration } from 'astro';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createCssPruner, scopeClassesIn } from '../prune-scoped-css';

/**
 * After the build, removes from every page the scoped CSS of components that page does not render
 * (see `config/prune-scoped-css.ts` for the rule and why it is safe). `PRUNE_CSS=0` turns it off, to
 * tell whether a styling bug comes from this step.
 */
export function pruneScopedCssIntegration(): AstroIntegration {
	return {
		name: 'prune-scoped-css',
		hooks: {
			'astro:build:done': ({ dir, logger }) => {
				if (process.env.PRUNE_CSS === '0') {
					logger.info('skipped (PRUNE_CSS=0)');
					return;
				}
				const outDir = fileURLToPath(dir);
				const scriptClasses = new Set<string>();
				for (const file of walk(outDir, /\.m?js$/)) {
					for (const name of scopeClassesIn(readFileSync(file, 'utf8'))) scriptClasses.add(name);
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
