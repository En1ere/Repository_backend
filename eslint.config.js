import js from '@eslint/js';
import stylistic from '@stylistic/eslint-plugin';
import globals from 'globals';
import tseslint from 'typescript-eslint';

const stylisticConfig = stylistic.configs.customize({
    indent: 4,
    quotes: 'single',
    semi: true,
    jsx: false,
    arrowParens: true,
    commaDangle: 'always-multiline',
    braceStyle: '1tbs',
});

export default tseslint.config(
    { ignores: ['dist', 'node_modules', 'coverage'] },
    {
        ...js.configs.recommended,
        files: ['**/*.{js,mjs,cjs}'],
        languageOptions: { globals: globals.node },
    },
    ...tseslint.configs.recommendedTypeChecked.map((config) => ({
        ...config,
        files: ['**/*.ts'],
    })),
    {
        files: ['**/*.ts'],
        languageOptions: {
            globals: globals.node,
            parserOptions: {
                projectService: true,
                tsconfigRootDir: import.meta.dirname,
                jsDocParsingMode: 'type-info',
            },
        },
        rules: {
            '@typescript-eslint/consistent-type-imports': ['error', { prefer: 'type-imports' }],
            '@typescript-eslint/no-unsafe-argument': 'off',
            '@typescript-eslint/no-unsafe-assignment': 'off',
            '@typescript-eslint/no-unsafe-call': 'off',
            '@typescript-eslint/no-unsafe-member-access': 'off',
            '@typescript-eslint/no-unsafe-return': 'off',
            '@typescript-eslint/require-await': 'off',
            '@typescript-eslint/no-unused-vars': [
                'error',
                {
                    argsIgnorePattern: '^_',
                    caughtErrorsIgnorePattern: '^_',
                    varsIgnorePattern: '^_',
                },
            ],
        },
    },
    {
        ...stylisticConfig,
        files: ['**/*.{js,mjs,cjs,ts}'],
        rules: {
            ...stylisticConfig.rules,
            '@stylistic/list-style': [
                'error',
                {
                    empty: 'never',
                    singleLine: { spacing: 'never' },
                    overrides: {
                        ObjectExpression: {
                            singleLine: {
                                spacing: 'always',
                                maxItems: 1,
                            },
                            multiLine: { minItems: 2 },
                        },
                        ObjectPattern: {
                            singleLine: {
                                spacing: 'always',
                                maxItems: 1,
                            },
                            multiLine: { minItems: 2 },
                        },
                        TSTypeLiteral: {
                            singleLine: {
                                spacing: 'always',
                                maxItems: 1,
                            },
                            multiLine: { minItems: 2 },
                        },
                        TSInterfaceBody: {
                            singleLine: {
                                spacing: 'always',
                                maxItems: 1,
                            },
                            multiLine: { minItems: 2 },
                        },
                        ImportDeclaration: { singleLine: { spacing: 'always' } },
                        ExportNamedDeclaration: { singleLine: { spacing: 'always' } },
                    },
                },
            ],
        },
    },
);
