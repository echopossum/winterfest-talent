import tseslint from 'typescript-eslint';

// Only the architecture rules live here; Prettier owns formatting and svelte-check owns types.
export default tseslint.config(
	{
		files: ['src/**/*.ts'],
		languageOptions: { parser: tseslint.parser }
	},
	{
		// Remote functions are thin adapters (ADR 0003): they reach the show domain module through
		// its index, never the database or the module's internals.
		files: ['src/lib/remote/**/*.ts'],
		rules: {
			'no-restricted-imports': [
				'error',
				{
					paths: [{ name: 'drizzle-orm', message: 'Queries belong in the show domain module.' }],
					patterns: [
						{
							group: ['#lib/server/db/*', '**/server/db/*'],
							message: 'Queries belong in the show domain module.'
						},
						{
							regex: 'server/show/(?!index\\.ts$)',
							message: "Import the show domain module through '#lib/server/show/index.ts'."
						}
					]
				}
			]
		}
	},
	{
		// Permission checks go through areas.ts, so each role rule lives in one place.
		files: ['src/**/*.ts'],
		ignores: [
			'src/**/*.test.ts',
			'src/test/**',
			'src/lib/server/show/areas.ts',
			'src/lib/server/show/users.ts'
		],
		rules: {
			'no-restricted-syntax': [
				'error',
				{
					selector:
						"BinaryExpression:has(> MemberExpression[property.name='role']):has(> Literal[value=/^(admin|judge|staff)$/])",
					message:
						'Check permissions with assertCanEnter/canEnter/assertIsJudge from areas.ts, not by comparing roles.'
				}
			]
		}
	}
);
