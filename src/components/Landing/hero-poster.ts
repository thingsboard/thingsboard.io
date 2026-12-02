import { getImage } from 'astro:assets';
import { rasterLoaders, SMART_IMAGE_QUALITY } from '@util/asset-modules';

/** The widths and `sizes` of the hero poster (`Hero.astro`), shared with the page that preloads it. */
export const HERO_POSTER_WIDTHS = [480, 768, 960, 1280, 1600, 1920];
export const HERO_POSTER_SIZES = '(min-width: 1024px) 80vw, (min-width: 750px) 50vw, 100vw';

/**
 * The poster's `srcset`, as `SmartImage` writes it, for a `<link rel="preload" imagesrcset>`. Takes the same
 * `/src/assets/...` path the page gives `Hero`, so the preload and the <img> cannot name different files.
 */
export async function heroPosterSrcset(poster: string): Promise<string> {
	const load = rasterLoaders[poster];
	if (!load) throw new Error(`heroPosterSrcset: no image at ${poster}`);
	const image = await load();
	const images = await Promise.all(
		HERO_POSTER_WIDTHS.map((width) => getImage({ src: image, width, quality: SMART_IMAGE_QUALITY }))
	);
	return images.map((img, i) => `${img.src} ${HERO_POSTER_WIDTHS[i]}w`).join(', ');
}
