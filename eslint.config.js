// перевіряє зібраний код (npm run lint складає його в .cache/lint)
import globals from 'globals';
const rules = {
  'no-unused-vars': ['error', {args: 'none', caughtErrors: 'none'}],
  'no-undef': 'error',
  'no-unreachable': 'error',
  'no-constant-condition': 'error',
  'no-dupe-keys': 'error',
  'no-redeclare': 'error',
  'no-func-assign': 'error',
  'no-dupe-else-if': 'error'
};
const lang = sourceType => ({ecmaVersion: 2024, sourceType, globals: {...globals.browser, moveCars: 'readonly'}});
export default [
  {files: ['.cache/lint/town.js'], languageOptions: lang('module'), rules},
  {files: ['.cache/lint/map.js'], languageOptions: lang('script'), rules},
  // сторінці зйомки потрібне не все зі спільних файлів
  {files: ['.cache/lint/map3d.js'], languageOptions: lang('script'), rules: {...rules, 'no-unused-vars': 'off'}}
];
