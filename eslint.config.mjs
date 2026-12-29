// @ts-check
import eslint from '@eslint/js';
import eslintPluginAstro from 'eslint-plugin-astro';
import globals from 'globals';
import { defineConfig } from 'eslint/config';
import tseslint from 'typescript-eslint';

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
		rules: {
			'no-restricted-imports': [
				'error',
				{
					patterns: [
						{
							regex: '^@astrojs/starlight/components$',
							message:
								"It can add styles of components the page does not use. Import '@starlight/components/<Name>.astro', or 'astro-expressive-code/components' for Code.",
						},
						{ regex: '^~/', message: 'Use the most specific @ alias from tsconfig.json.' },
						{
							// `.ts` and `.js` paths are for files that also load outside Vite; the listed folders have no alias.
							regex: '^\\.\\./(?!.*\\.[jt]s$)(?!(\\.\\./)*(node_modules|config|public|astro\\.sidebar)\\b)',
							message: 'Use the most specific @ alias from tsconfig.json.',
						},
					],
				},
			],
			'no-restricted-syntax': [
				'error',
				{
					selector: ':matches(ImportExpression, TSImportType) Literal[value=/^~\\u002F/]',
					message: 'Use the most specific @ alias from tsconfig.json.',
				},
				{
					selector: 'JSXOpeningElement[name.name="a"] > JSXAttribute[name.name="target"][value.value="_blank"]',
					message:
						'Spread newTabAttrs(true) or externalLinkAttrs(href) from @util/external-links instead of target and rel.',
				},
			],
		},
	},
	{
		files: ['src/**', 'config/**', 'scripts/**'],
		rules: {
			'no-warning-comments': ['error', { terms: ['figma'], location: 'anywhere' }],
		},
	},
]);
