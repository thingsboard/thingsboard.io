import type { ImageMetadata } from 'astro';
import { getImage } from 'astro:assets';

/**
 * The hero poster at every width the hero shows it, with the attributes of an image on the first screen.
 * Side by side (landscape from 750px) the poster takes half the screen, 80% from 1024px; below 750px and on
 * portrait screens it spans the full width under the copy. The page preloads from the same result `Hero` renders.
 */
export const getHeroPoster = (src: ImageMetadata) =>
	getImage({
		src,
		widths: [480, 768, 960, 1280, 1600, 1920],
		sizes:
			'(min-width: 1024px) and (orientation: landscape) 80vw, (min-width: 750px) and (orientation: landscape) 50vw, 100vw',
		priority: true,
		quality: 85,
	});
