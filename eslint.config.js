import js from "@eslint/js";
import tseslint from "typescript-eslint";
import react from "eslint-plugin-react";
import reactHooks from "eslint-plugin-react-hooks";
import prettier from "eslint-config-prettier/flat";
import globals from "globals";

export default tseslint.config(
  {
    ignores: [
      "dist",
      "example/dist",
      "node_modules",
      "**/node_modules",
      // The fails fixture deliberately violates rules-of-hooks; it is
      // exercised separately via `npm run lint:fixtures`.
      "src/__lint__/fails.tsx",
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ["**/*.{ts,tsx,mjs,js}"],
    languageOptions: {
      globals: { ...globals.browser, ...globals.node },
    },
    plugins: {
      react,
      "react-hooks": reactHooks,
    },
    rules: {
      ...react.configs.recommended.rules,
      ...reactHooks.configs.recommended.rules,
      // jsx automatic runtime — no need for React in scope.
      "react/react-in-jsx-scope": "off",
      // Underscore-prefixed identifiers are conventionally intentional.
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],
    },
    settings: { react: { version: "detect" } },
  },
  {
    // Type-tests are compile-only: `const useX = ...` is consumed via
    // `typeof useX`, and `void (<JSX/>)` is a deliberate type-check
    // assertion. Loosen rules that would otherwise flag the pattern.
    files: ["src/**/*.type-tests.{ts,tsx}"],
    rules: {
      "@typescript-eslint/no-unused-vars": "off",
      "@typescript-eslint/no-unused-expressions": "off",
    },
  },
  // Disable any stylistic rules that would conflict with Prettier. Must
  // come last so it overrides earlier rule blocks.
  prettier,
);
