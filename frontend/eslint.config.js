import reactHooks from 'eslint-plugin-react-hooks';
export default [{
  ignores: ['dist/**', 'node_modules/**'],
}, {
  files: ['**/*.{js,jsx}'],
  languageOptions: {
    ecmaVersion: 'latest', sourceType: 'module',
    parserOptions: { ecmaFeatures: { jsx: true } },
    globals: { console: 'readonly', fetch: 'readonly', document: 'readonly' },
  },
  plugins: { 'react-hooks': reactHooks },
  rules: {
    'no-undef': 'error',
    'no-unused-vars': ['error', { varsIgnorePattern: '^[A-Z_]', argsIgnorePattern: '^_' }],
    ...reactHooks.configs.recommended.rules,
  },
}];
