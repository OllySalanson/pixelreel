import js from '@eslint/js';
import globals from 'globals';

export default [
  { ignores: ['node_modules/', '.venv/', 'models/', 'plugins/pixel-reel/skills/', '.extension/'] },   // the plugin's skill is made by npm run skill, .extension/ by npm run extension
  js.configs.recommended,
  {
    languageOptions: { ecmaVersion: 2023, sourceType: 'module' },
    rules: {
      'no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      'prefer-const': 'error',
      eqeqeq: ['error', 'smart']
    }
  },
  { files: ['src/**/*.js', 'reels/**/*.js', 'scripts/templates/*.js', 'scripts/site-fit.js', 'scripts/site-press.js', 'scripts/bank-browse/*.js', 'service/app-bridge.js', 'site/js/*.js'], languageOptions: { globals: globals.browser } },
  { files: ['extension/**/*.js'], languageOptions: { globals: { ...globals.browser, chrome: 'readonly' } } },   // the Pixel Reel button for browsers
  { files: ['site/js/sw.js'], languageOptions: { sourceType: 'script', globals: globals.serviceworker } },   // the service worker: not a module
  { files: ['scripts/**/*.mjs', 'service/**/*.mjs', 'test/**/*.js', 'eslint.config.js'], languageOptions: { globals: globals.node } }
];
