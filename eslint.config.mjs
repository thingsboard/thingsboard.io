// @ts-check
import eslint from '@eslint/js';
import eslintPluginAstro from 'eslint-plugin-astro';
import globals from 'globals';
import { defineConfig } from 'eslint/config';
import tseslint from 'typescript-eslint';

const USE_ALIAS = 'Use the most specific @ alias from tsconfig.json.';
const OWN_COMPONENTS =
	"Use this site's own '@components/Tabs.astro', '@components/TabItem.astro' or '@components/starlight/Icon.astro'.";

/** Skips `../` paths that leave `src/`. */
const OUTSIDE_SRC = '(?!(\\.\\./)*(node_modules|config|public|astro\\.sidebar)\\b)';

/**
 * @param {{ regex: string, message: string }} parentPath
 * @returns {import('eslint').Linter.RulesRecord}
 */
const importAndLinkRules = (parentPath) => {
	const patterns = [
		{
			regex: '^@astrojs/starlight/components$',
			message: `It can add styles of components the page does not use. Import '@starlight/components/<Name>.astro', or 'astro-expressive-code/components' for Code. For Tabs, TabItem and Icon: ${OWN_COMPONENTS}`,
		},
		{
			regex: '^@starlight/components/(Tabs|TabItem|Icon)\\.astro$',
			message: OWN_COMPONENTS,
		},
		{ regex: '^~/', message: USE_ALIAS },
		parentPath,
	];
	return {
		'no-restricted-imports': ['error', { patterns }],
		'no-restricted-syntax': [
			'error',
			// `no-restricted-imports` does not see `import('…')`. A selector regex cannot hold a plain slash.
			...patterns.map(({ regex, message }) => ({
				selector: `:matches(ImportExpression, TSImportType) Literal[value=/${regex.replaceAll('/', '\\u002F')}/]`,
				message,
			})),
			{
				selector:
					'JSXOpeningElement[name.name=/^(a|area)$/] > JSXAttribute[name.name="target"] Literal[value="_blank"]',
				message:
					'Spread newTabAttrs(true) or externalLinkAttrs(href) from @util/external-links instead of target and rel.',
			},
		],
	};
};

export default defineConfig([
	{
		ignores: ['**/dist', '**/node_modules', '**/.astro', '**/.github', '**/.changeset', 'public/resources/**'],
	},

	// Global config
	// JavaScript
	eslint.configs.recommended,
	// TypeScript
	...tseslint.configs.recommended,
	{
		rules: {
			'@typescript-eslint/no-explicit-any': 'off',
		},
	},
	// Allow triple-slash references in `*.d.ts` files.
	{
		files: ['**/*.d.ts'],
		rules: {
			'@typescript-eslint/triple-slash-reference': 'off',
		},
	},

	// Astro
	...eslintPluginAstro.configs.recommended,

	// Set globals for Node scripts.
	{
		files: ['scripts/**'],
		languageOptions: {
			globals: globals.node,
		},
	},
	// Set globals for plain browser scripts, which pages may inline as is.
	{
		files: ['src/scripts/**/*.js'],
		languageOptions: {
			globals: globals.browser,
		},
	},

	// Project conventions, see "Code style" in CLAUDE.md.
	{
		files: ['src/**'],
		rules: importAndLinkRules({
			// These paths are for files that also load outside Vite, where aliases do not resolve.
			regex: `^\\.\\./(?!.*\\.(json|m?[jt]s)$)${OUTSIDE_SRC}`,
			message: `${USE_ALIAS} A file that scripts/ or astro.config.ts loads keeps the relative path, with its extension.`,
		}),
	},
	{
		files: ['src/**/*.astro', 'src/**/*.astro/*.{js,ts}'],
		rules: importAndLinkRules({ regex: `^\\.\\./${OUTSIDE_SRC}`, message: USE_ALIAS }),
	},
	{
		files: ['src/**', 'config/**', 'scripts/**'],
		rules: {
			'no-warning-comments': ['error', { terms: ['figma'], location: 'anywhere' }],
		},
	},
]);
