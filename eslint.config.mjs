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
    "public/ocr-runtime/**",
    "next-env.d.ts",
    "mobile/android/**",
    "mobile/ios/**",
    "mobile/dist/**",
    "mobile/node_modules/**",
    "mobile/src/**",
    "mobile/vite.config.ts",
  ]),
]);

export default eslintConfig;
