import tseslint from '@eslint/js';
import reactPlugin from '@eslint/plugin-react';
import jsxA11y from 'eslint-plugin-jsx-a11y';

const jsxA11yOptions = {
  rules: {
    'jsx-a11y/alt-text': 'error',
    'jsx-a11y/alt-text-images': 'error',
    'jsx-a11y/headings-have-content': 'error',
    'jsx-a11y/href-no-hash': 'error',
    'jsx-a11y/img-redundant-alt': 'error',
    'jsx-a11y/inputs-have-associated-labels': 'error',
    'jsx-a11y/landmarks-have-heading': 'error',
    'jsx-a11y/meta-tags': 'error',
    'jsx-a11y/no-redundant-roles': 'error',
    'jsx-a11y/no-unknownhtml-elements': 'error',
    'jsx-a11y/role-has-required-aria-props': 'error',
    'jsx-a11y/role-supports-aria-props': 'error',
    'jsx-a11y/scope': 'error',
  },
};

export default [
  // Ignore config
  { ignores: ['.next/', 'node_modules/', '.git/', '*.build/', 'public/assets/'] },

  // TSLint config (JS version, no TypeScript)
  ...tseslint.configs.recommended,

  // React plugin
  {
    files: ['**/*.{js,jsx}'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      parserOptions: {
        ecmaFeatures: {
          jsx: true,
        },
      },
      rules: {
        'no-unused-vars': 'off',
      },
    },
    plugins: {
      react: reactPlugin,
      'jsx-a11y': jsxA11y,
    },
  },

  // JSX a11y rules
  {
    files: ['**/*.{js,jsx}'],
    plugins: {
      'jsx-a11y': jsxA11y,
    },
    rules: {
      ...jsxA11yOptions.rules,
      'jsx-a11y/anchor-is-valid': ['error', { 'special-links': ['external', 'top'] }],
      'jsx-a11y/button-has-text': 'error',
      'jsx-a11y/label-has-associated-control': [
        'error',
        {
        controlComponents: ['input', 'select', 'textarea'],
        },
      ],
    },
  },

  // Language agnostic rules
  {
    rules: {
      'no-restricted-globals': ['error', 'window', 'document'],
      'no-console': ['error', { allow: ['warn', 'error'] }],
    },
  },
];