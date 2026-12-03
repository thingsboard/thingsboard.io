import { rasterLoaders, SMART_IMAGE_LOCAL_PREFIX, srcsetFor } from '@util/asset-modules';

/** Widths and `sizes` of the hero poster, for `Hero.astro` and the page that preloads it. */
export const HERO_POSTER_WIDTHS = [480, 768, 960, 1280, 1600, 1920];
export const HERO_POSTER_SIZES = '(min-width: 1024px) 80vw, (min-width: 750px) 50vw, 100vw';

/** The poster's `srcset` for a preload link, from the same `/src/assets/...` path the page gives `Hero`. */
export async function heroPosterSrcset(poster: string): Promise<string> {
	// `SmartImage` loads any other path from the image CDN, without a srcset.
	const load = poster.startsWith(SMART_IMAGE_LOCAL_PREFIX) ? rasterLoaders[poster] : undefined;
	if (!load) throw new Error(`heroPosterSrcset: no local image at ${poster}`);
	return srcsetFor(await load(), HERO_POSTER_WIDTHS);
}
