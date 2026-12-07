import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["tests/**/*.test.ts"],
    // Tests share one local database; run files one after another.
    fileParallelism: false,
    testTimeout: 20_000,
  },
});
