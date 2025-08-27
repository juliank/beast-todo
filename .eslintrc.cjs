module.exports = {
  root: true,
  env: { browser: true, es2022: true, node: true },
  parser: '@typescript-eslint/parser',
  parserOptions: { ecmaVersion: 'latest', sourceType: 'module' },
  plugins: ['@typescript-eslint','import','promise','security'],
  extends: [
    'eslint:recommended',
    'plugin:@typescript-eslint/recommended',
    'plugin:import/recommended',
    'plugin:promise/recommended',
    'plugin:security/recommended',
    'prettier'
  ],
  ignorePatterns: ['dist','node_modules'],
  rules: {
    'import/no-unresolved': 'off', // TS handles this
    '@typescript-eslint/explicit-module-boundary-types': 'off'
  }
};