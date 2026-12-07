// Lint config for the shared packages. The apps have their own:
// apps/admin uses eslint-config-next, apps/roaster uses eslint-config-expo.
import js from "@eslint/js";
import tseslint from "typescript-eslint";

export default tseslint.config(
  { ignores: ["apps/**", "**/node_modules/**", "**/dist/**"] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
);
