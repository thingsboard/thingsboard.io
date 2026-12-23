// Prints a rendered installer script: node --experimental-transform-types scripts/installer/render-cli.ts install.sh
import { readFileSync } from 'node:fs';
import { renderInstaller } from '../../src/installer/render.ts';

const read = (name: string) => readFileSync(new URL(`../../src/installer/${name}`, import.meta.url), 'utf8');
process.stdout.write(renderInstaller(read(process.argv[2]), read('docker-compose.yml')));
