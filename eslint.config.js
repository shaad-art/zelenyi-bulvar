import globals from 'globals';
const g = {...globals.browser, moveCars: 'readonly'};
const rules = {
  'no-unused-vars': ['warn', {args: 'none', caughtErrors: 'none'}],
  'no-undef': 'error',
  'no-unreachable': 'warn',
  'no-dupe-keys': 'error',
  'no-redeclare': 'error',
  'no-func-assign': 'error',
  'no-dupe-else-if': 'warn',
  'no-empty': 'off'
};
export default [
  {files: ['src/town.js'], languageOptions: {ecmaVersion: 2024, sourceType: 'module', globals: g}, rules},
  // спільні шматки вставляються в середину скрипта карти, тож невідомі імена тут нормальні
  {
    files: ['src/shared/*.js'],
    languageOptions: {ecmaVersion: 2024, sourceType: 'script', globals: g},
    rules: {...rules, 'no-undef': 'off', 'no-unused-vars': 'off'}
  }
];
