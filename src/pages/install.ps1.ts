import type { APIRoute } from 'astro';
import template from '@root/installer/install.ps1?raw';
import { installerResponse } from '@root/installer/render';

export const GET: APIRoute = () => installerResponse(template);
