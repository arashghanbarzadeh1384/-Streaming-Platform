import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // The NestJS backend and its generated/build output have their own toolchain
    // (oxlint) and must not be linted by the frontend ESLint config.
    "backend/**",
    "coverage/**",
    "node_modules/**",
  ]),
]);

export default eslintConfig;
