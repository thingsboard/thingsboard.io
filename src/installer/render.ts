import { installerYaml } from '@data/docker-compose';
import { PE_FULL_VER } from '@data/versions';

/** Origin of this build (`PUBLIC_SITE_URL` on staging), so that the commands there run the script from there. */
export const INSTALLER_ORIGIN = new URL(import.meta.env.SITE).origin;

/** The response of `/install.sh` and `/install.ps1`: the template with the site, the current version and the Compose file. */
export function installerResponse(template: string): Response {
	const values: Record<string, string> = { SITE: INSTALLER_ORIGIN, TB_VERSION: PE_FULL_VER, COMPOSE: installerYaml };
	const script = template.replace(/@@([A-Z_]+)@@/g, (placeholder, name: string) => {
		if (!(name in values)) throw new Error(`Unknown installer placeholder: ${placeholder}`);
		return values[name];
	});
	return new Response(script, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
