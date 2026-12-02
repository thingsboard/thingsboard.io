import { getImage } from 'astro:assets';
import type { ImageMetadata } from 'astro';

/** The widths and `sizes` of the hero poster (`Hero.astro`), shared with the page that preloads it. */
export const HERO_POSTER_WIDTHS = [480, 768, 960, 1280, 1600, 1920];
export const HERO_POSTER_SIZES = '(min-width: 1024px) 80vw, (min-width: 750px) 50vw, 100vw';

// `SmartImage`'s default quality. The preload must name the same files as the <img>, or the browser
// downloads the poster twice.
const QUALITY = 85;

/** The poster's `srcset`, as `SmartImage` writes it, for a `<link rel="preload" imagesrcset>`. */
export async function heroPosterSrcset(image: ImageMetadata): Promise<string> {
	const images = await Promise.all(
		HERO_POSTER_WIDTHS.map((width) => getImage({ src: image, width, quality: QUALITY }))
	);
	return images.map((img, i) => `${img.src} ${HERO_POSTER_WIDTHS[i]}w`).join(', ');
}
