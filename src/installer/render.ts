// Relative import on purpose: the tests in scripts/installer run this file in plain Node, which resolves no aliases.
import { PE_FULL_VER } from '../data/versions.ts';

/** Puts the current ThingsBoard version and the Compose file into an installer script template. */
export function renderInstaller(template: string, compose: string): string {
	const values: Record<string, string> = {
		TB_VERSION: PE_FULL_VER,
		COMPOSE: compose.trimEnd(),
	};
	return template.replace(/@@([A-Z_]+)@@/g, (placeholder, name: string) => {
		if (!(name in values)) throw new Error(`Unknown installer placeholder: ${placeholder}`);
		return values[name];
	});
}
