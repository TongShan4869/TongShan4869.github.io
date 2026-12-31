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
    // Plain modules that go to the browser as they are, and a packed library
    "public/**",
  ]),
  // The exported pages run without Next.js in the browser (scripts/finish.mjs), so links and images are plain ones, and the one script is a module
  { rules: { "@next/next/no-html-link-for-pages": "off", "@next/next/no-img-element": "off", "@next/next/no-sync-scripts": "off" } },
]);

export default eslintConfig;
