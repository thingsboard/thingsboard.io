import type { APIRoute } from 'astro';
import compose from '@root/installer/docker-compose.yml?raw';
import script from '@root/installer/install.ps1?raw';
import { renderInstaller } from '@root/installer/render';

export const GET: APIRoute = () =>
	new Response(renderInstaller(script, compose), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
