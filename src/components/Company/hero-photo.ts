import firstHeroPhoto from '@root/assets/images/company-images/company-photo-carousel-1.webp';

/**
 * The carousel's first item and the size of its single photos. The carousel renders this item first and the
 * company page preloads its photo at this size, so reordering the carousel cannot leave the preload behind.
 */
export const FIRST_HERO_ITEM = {
	type: 'single',
	src: firstHeroPhoto,
	alt: 'A man smiles while working on a laptop in an office setting. Three other men sit in the background.',
} as const;
export const HERO_SINGLE_SIZE = { width: 900, height: 600 };
