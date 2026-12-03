import type { ImageMetadata } from 'astro';
import { getImage } from 'astro:assets';

/** The hero poster at every width the hero shows it. The page preloads from the same result `Hero` renders. */
export const getHeroPoster = (src: ImageMetadata) =>
	getImage({
		src,
		widths: [480, 768, 960, 1280, 1600, 1920],
		sizes: '(min-width: 1024px) 80vw, (min-width: 750px) 50vw, 100vw',
		quality: 85,
	});
